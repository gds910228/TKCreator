"""
Task service: generation channels, credits, cancellation and failure reporting.

Flow (both channels):
1. insert the task row as ``pending`` and record the channel/provider,
2. deduct credits through the Supabase RPC (check + deduct in one transaction),
3. call the provider (rabbit or ark) through the channel registry,
4. persist results into object storage and finish the row, or
   mark it ``failed`` with ``error_code``/``error_message`` and refund the credits.

Credits are refunded once per task (guarded by ``metadata.credits_refunded``) on
generation failure, poll-reported failure and cancellation.
"""

from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from supabase import Client, create_client

from app.config import settings
from app.core import metrics
from app.core.exceptions import (
    AIServiceException,
    AppException,
    InsufficientCreditsException,
    TaskNotFoundException,
)
from app.services import credit_service
from app.services.providers.base import ImageGenRequest, VideoGenRequest
from app.services.providers.registry import get_provider
from app.services.storage_service import storage_service

logger = logging.getLogger(__name__)

supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)

# Per-image credit prices (定价策略：兔子平台$5=￥3.5，实际充值￥79.2=1000积分，即1积分≈￥0.0792).
IMAGE_MODEL_COSTS = {
    "nano-banana": 1,
    "nano-banana-2": 3,
    "nano-banana-pro": 4,
    "nano-banana-pro-2k": 4,
    "nano-banana-pro-4k": 6,
    "flux-kontext-pro": 3,
    "flux-kontext-max": 6,
    "doubao-seedream-5-0-pro-260628": 3,
}
DEFAULT_IMAGE_COST = 1

# Per-video credit prices; unknown models (e.g. seedance-2.0-mini) fall back
# to DEFAULT_VIDEO_COST so the flat pre-refactor price keeps covering them.
VIDEO_MODEL_COSTS = {
    "sora-2": 2,
    "sora-2-pro": 42,
    "veo3": 11,
    "veo3.1": 11,
    "veo3.1-pro": 53,
    "veo3.1-components": 11,
}
DEFAULT_VIDEO_COST = 5

ACTIVE_STATUSES = ("pending", "queued", "processing", "in_progress")
TERMINAL_STATUSES = ("completed", "failed", "cancelled")

# Daily-limit reasons returned by is_daily_limit_exceeded().
DAILY_LIMIT_REASON_PER_USER = "per_user"
DAILY_LIMIT_REASON_TOTAL = "total"

# The daily counter window is the Asia/Shanghai (UTC+8) calendar day, so the
# boundary does not drift with the server timezone (production runs in UTC).
DAILY_LIMIT_TIMEZONE = timezone(timedelta(hours=8))


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def daily_window_start_iso(now: Optional[datetime] = None) -> str:
    """UTC ISO timestamp for 00:00 (UTC+8) of the calendar day of ``now``."""
    moment = now or datetime.now(DAILY_LIMIT_TIMEZONE)
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    start = moment.astimezone(DAILY_LIMIT_TIMEZONE).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    return start.astimezone(timezone.utc).isoformat()


def is_daily_limit_exceeded(
    user_count: int,
    total_count: int,
    per_user_limit: int,
    total_limit: int,
) -> Optional[str]:
    """Return the reason the daily limit is hit, or ``None`` when within limits.

    A limit value <= 0 means "unlimited". The comparison is ``>=`` because the
    caller runs it *before* inserting the next task: when a user has already
    created ``limit`` tasks today they cannot create another one, so at most
    ``limit`` tasks are created per day. The per-user reason wins when both
    limits are exhausted, since it is the more actionable message.
    """
    per_user_limit = int(per_user_limit or 0)
    total_limit = int(total_limit or 0)
    if per_user_limit > 0 and int(user_count or 0) >= per_user_limit:
        return DAILY_LIMIT_REASON_PER_USER
    if total_limit > 0 and int(total_count or 0) >= total_limit:
        return DAILY_LIMIT_REASON_TOTAL
    return None


def image_cost(model: str, quantity: int) -> int:
    return IMAGE_MODEL_COSTS.get(model, DEFAULT_IMAGE_COST) * max(int(quantity or 1), 1)


def video_cost(model: str) -> int:
    return VIDEO_MODEL_COSTS.get(model, DEFAULT_VIDEO_COST)


def _metadata(payload: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    return dict(payload or {})


class TaskService:
    # ------------------------------------------------------------------ helpers
    def _insert_task(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        response = supabase.table("video_tasks").insert(payload).execute()
        return response.data[0]

    def _update_task(self, task_id: str, patch: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        response = supabase.table("video_tasks").update(patch).eq("id", task_id).execute()
        return response.data[0] if response.data else None

    # ---------------------------------------------------------- daily limits
    def _count_today_tasks(self, user_id: Optional[str] = None) -> int:
        """Count today's generation tasks; ``video_tasks`` is the source of truth.

        Passing ``user_id`` restricts the count to that user, omitting it counts
        every task created today (whole-site). Images and videos share the same
        table and are counted together.
        """
        query = (
            supabase.table("video_tasks")
            .select("id", count="exact")
            .gte("created_at", daily_window_start_iso())
        )
        if user_id:
            query = query.eq("user_id", user_id)
        response = query.execute()
        return int(response.count or 0)

    def _check_daily_limit(self, user_id: str) -> None:
        """Enforce the per-user / whole-site daily generation limits.

        Must run before the task row is inserted. Raises
        ``AIServiceException(DAILY_LIMIT_EXCEEDED, 429)`` when an active limit is
        reached. Counter-read failures are logged and fail open: the credits
        deduction (an atomic RPC) stays the authoritative gate, and a transient
        read failure must not turn into a whole-site outage.
        """
        per_user_limit = int(settings.DAILY_TASK_LIMIT_PER_USER or 0)
        total_limit = int(settings.DAILY_TASK_LIMIT_TOTAL or 0)
        if per_user_limit <= 0 and total_limit <= 0:
            return
        try:
            user_count = self._count_today_tasks(user_id) if per_user_limit > 0 else 0
            total_count = self._count_today_tasks() if total_limit > 0 else 0
        except Exception as exc:  # noqa: BLE001 - documented fail-open, see docstring
            logger.error(
                "Daily limit counter query failed for user %s: %s", user_id, exc
            )
            return
        reason = is_daily_limit_exceeded(user_count, total_count, per_user_limit, total_limit)
        if reason is None:
            return
        if reason == DAILY_LIMIT_REASON_PER_USER:
            message = (
                f"个人今日生成额度已用尽（今日已创建 {user_count} 次，"
                f"上限 {per_user_limit} 次/天），请明天再试"
            )
        else:
            message = (
                f"全站今日生成额度已用尽（今日已创建 {total_count} 次，"
                f"上限 {total_limit} 次/天），请明天再试"
            )
        logger.warning("Daily limit hit for user %s: %s", user_id, reason)
        raise AIServiceException(message, error_code="DAILY_LIMIT_EXCEEDED", status_code=429)

    async def _charge_credits(self, task: Dict[str, Any]) -> None:
        """Check + deduct in a single RPC; a failure marks the task as failed."""
        cost = int(task.get("credits_cost") or 0)
        if cost <= 0:
            return
        await credit_service.get_credits(task["user_id"])  # ensures a credits row
        try:
            await credit_service.deduct_credits(
                task["user_id"],
                cost,
                task_id=task["id"],
                description=f"任务 {task['id']} 消耗积分",
            )
        except Exception as exc:  # noqa: BLE001 - re-raised as a typed error
            text = str(exc)
            if "Insufficient credits" in text:
                balance = await credit_service.get_balance(task["user_id"])
                await self._patch_failed(task, "INSUFFICIENT_CREDITS", "积分不足，无法创建任务")
                raise InsufficientCreditsException(required=cost, available=balance) from exc
            raise

    async def _refund_credits(self, task: Dict[str, Any], reason: str) -> Optional[Dict[str, Any]]:
        """Refund a task's credits exactly once; returns the metadata patch."""
        cost = int(task.get("credits_cost") or 0)
        metadata = _metadata(task.get("metadata"))
        if cost <= 0 or metadata.get("credits_refunded"):
            return None
        try:
            await credit_service.add_credits(
                task["user_id"],
                cost,
                "refund",
                description=f"{reason}：任务 {task['id']}",
            )
        except Exception as exc:  # noqa: BLE001 - refund must not mask the real error
            logger.error("Failed to refund task %s: %s", task["id"], exc)
            return None
        metadata["credits_refunded"] = True
        metadata["credits_refunded_at"] = _now()
        metadata["credits_refund_reason"] = reason
        metrics.credits_refunded(str(task.get("channel") or "unknown"))
        return metadata

    async def _patch_failed(
        self,
        task: Dict[str, Any],
        error_code: str,
        error_message: str,
        refund_reason: Optional[str] = None,
    ) -> Dict[str, Any]:
        metadata = _metadata(task.get("metadata"))
        patch: Dict[str, Any] = {
            "status": "failed",
            "error_code": error_code[:50],
            "error_message": error_message[:2000],
            "completed_at": _now(),
        }
        metrics.task_failed(str(task.get("channel") or "unknown"), error_code)
        if refund_reason:
            refunded = await self._refund_credits(task, refund_reason)
            if refunded is not None:
                metadata = refunded
        patch["metadata"] = metadata
        updated = self._update_task(task["id"], patch)
        logger.warning("Task %s failed: %s (%s)", task["id"], error_message, error_code)
        return updated or {**task, **patch}

    async def _mark_failed(self, task: Dict[str, Any], error_code: str, error_message: str) -> Dict[str, Any]:
        return await self._patch_failed(task, error_code, error_message, refund_reason="生成失败退还积分")

    @staticmethod
    async def _persist_media(
        provider,
        url: str,
        filename: str,
        content_type: Optional[str],
        task: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Download a provider URL and store it in long-lived object storage."""
        content = await provider.download(url)
        saved = await storage_service.save_file_persistent(
            content,
            filename,
            content_type,
            user_id=task.get("user_id"),
            task_id=task.get("id"),
        )
        saved["provider_url"] = url
        return saved

    # ------------------------------------------------------------- image tasks
    async def create_image_task(
        self,
        user_id: str,
        prompt: str,
        model: str = "nano-banana",
        size: str = "1:1",
        quantity: int = 1,
        input_reference_urls: Optional[List[str]] = None,
        channel: Optional[str] = None,
        watermark: Optional[bool] = None,
        task_type: str = "image_model",
    ) -> Dict[str, Any]:
        self._check_daily_limit(user_id)
        provider = get_provider(channel)
        quantity = max(int(quantity or 1), 1)
        reference_images = list(input_reference_urls or [])
        watermark_value = bool(settings.GENERATION_WATERMARK if watermark is None else watermark)
        cost = image_cost(model, quantity)

        input_params = {
            "prompt": prompt,
            "size": size,
            "quantity": quantity,
            "input_reference_urls": reference_images,
            "channel": provider.channel,
            "watermark": watermark_value,
        }

        task = self._insert_task(
            {
                "user_id": user_id,
                "task_type": task_type,
                "model": model,
                "channel": provider.channel,
                "status": "pending",
                "input_params": input_params,
                "credits_cost": cost,
                "metadata": {"provider": provider.channel},
            }
        )
        await self._charge_credits(task)
        self._update_task(task["id"], {"status": "processing", "started_at": _now()})
        metrics.task_created(provider.channel, task_type)

        concurrency = max(1, min(quantity, int(settings.MAX_CONCURRENT_TASKS or 1)))
        semaphore = asyncio.Semaphore(concurrency)

        async def generate_one(_index: int):
            async with semaphore:
                return await provider.generate_image(
                    ImageGenRequest(
                        prompt=prompt,
                        model=model,
                        size=size,
                        reference_images=reference_images,
                        watermark=watermark_value,
                    )
                )

        try:
            outcomes = await asyncio.wait_for(
                asyncio.gather(*[generate_one(index) for index in range(quantity)], return_exceptions=True),
                timeout=float(settings.TASK_TIMEOUT_SECONDS or 600),
            )
        except asyncio.TimeoutError:
            message = f"生成超时（超过 {settings.TASK_TIMEOUT_SECONDS} 秒未返回）"
            await self._mark_failed(task, "GENERATION_TIMEOUT", message)
            raise AIServiceException(message, error_code="GENERATION_TIMEOUT", status_code=504)

        output_urls: List[str] = []
        failures: List[str] = []
        provider_payloads: List[Any] = []
        stored: List[Dict[str, Any]] = []
        external_task_id: Optional[str] = None

        for index, outcome in enumerate(outcomes):
            if isinstance(outcome, BaseException):
                failures.append(f"第 {index + 1} 张：{outcome}")
                continue
            provider_payloads.append(getattr(outcome, "raw", None))
            if external_task_id is None and getattr(outcome, "provider_task_id", None):
                external_task_id = outcome.provider_task_id
            for url in list(getattr(outcome, "urls", []) or []):
                try:
                    saved = await self._persist_media(
                        provider,
                        url,
                        f"{model}_{uuid.uuid4().hex[:8]}_{index}.png",
                        "image/png",
                        task,
                    )
                    output_urls.append(saved["url"])
                    stored.append(saved)
                    if saved.get("warning"):
                        logger.warning("Task %s storage fallback: %s", task["id"], saved["warning"])
                except Exception as exc:  # noqa: BLE001 - keep the user-visible artifact
                    logger.error("Failed to persist image for task %s: %s", task["id"], exc)
                    failures.append(f"第 {index + 1} 张保存失败：{exc}")
                    output_urls.append(url)

        if not output_urls:
            detail = "；".join(failures[:3]) if failures else "上游未返回任何可用图片"
            message = f"图片生成失败：{detail}"
            await self._mark_failed(task, "IMAGE_GENERATION_FAILED", message)
            raise AIServiceException(message, error_code="IMAGE_GENERATION_FAILED", status_code=502)

        metadata: Dict[str, Any] = {
            "provider": provider.channel,
            "provider_responses": provider_payloads,
            "stored": stored,
        }
        patch: Dict[str, Any] = {
            "status": "completed",
            "progress": 100,
            "output_urls": output_urls,
            "metadata": metadata,
            "completed_at": _now(),
        }
        if external_task_id:
            patch["external_task_id"] = external_task_id[:100]
        if failures:
            metadata["partial_failures"] = failures
            patch["error_code"] = "PARTIAL_FAILURE"
            patch["error_message"] = "部分图片生成失败：" + "；".join(failures[:3])
            metrics.task_failed(provider.channel, "PARTIAL_FAILURE")
        metrics.task_completed(provider.channel, task_type)
        return self._update_task(task["id"], patch) or {**task, **patch}

    # ------------------------------------------------------------- video tasks
    async def create_video_task(
        self,
        user_id: str,
        prompt: str,
        model: str = "sora-2",
        seconds: str = "10",
        size: str = "1280x720",
        input_reference_url: Optional[str] = None,
        channel: Optional[str] = None,
        watermark: Optional[bool] = None,
        task_type: str = "video_model",
        mode: Optional[str] = None,
        first_frame_url: Optional[str] = None,
        last_frame_url: Optional[str] = None,
        reference_image_urls: Optional[List[str]] = None,
        duration_seconds: Optional[int] = None,
    ) -> Dict[str, Any]:
        self._check_daily_limit(user_id)
        provider = get_provider(channel)
        watermark_value = bool(settings.GENERATION_WATERMARK if watermark is None else watermark)

        # Duration: the explicit request wins, otherwise the legacy "seconds"
        # field is honoured, otherwise the provider applies the model minimum.
        duration_value = duration_seconds
        if duration_value is None and seconds not in (None, ""):
            try:
                duration_value = int(float(str(seconds)))
            except (TypeError, ValueError):
                duration_value = None

        reference_images = [url for url in (reference_image_urls or []) if url]
        if input_reference_url and input_reference_url not in reference_images:
            if mode == "reference_images":
                reference_images = [input_reference_url, *reference_images]
            else:
                first_frame_url = first_frame_url or input_reference_url

        if mode in (None, ""):
            if reference_images:
                mode = "reference_images"
            else:
                mode = "first_frame"

        if mode == "reference_images" and not reference_images and first_frame_url:
            reference_images = [first_frame_url]
            first_frame_url = None

        input_params = {
            "prompt": prompt,
            "seconds": str(seconds) if seconds is not None else None,
            "size": size,
            "mode": mode,
            "duration_seconds": duration_value,
            "channel": provider.channel,
            "watermark": watermark_value,
            "first_frame_url": first_frame_url,
            "last_frame_url": last_frame_url,
            "reference_image_urls": reference_images,
            "input_reference_url": input_reference_url,
        }

        task = self._insert_task(
            {
                "user_id": user_id,
                "task_type": task_type,
                "model": model,
                "channel": provider.channel,
                "status": "pending",
                "input_params": input_params,
                "credits_cost": video_cost(model),
                "metadata": {"provider": provider.channel},
            }
        )
        await self._charge_credits(task)
        self._update_task(task["id"], {"status": "processing", "started_at": _now()})

        try:
            submitted = await asyncio.wait_for(
                provider.submit_video(
                    VideoGenRequest(
                        prompt=prompt,
                        model=model,
                        size=size,
                        mode=mode,
                        duration_seconds=duration_value,
                        first_frame_url=first_frame_url,
                        last_frame_url=last_frame_url,
                        reference_image_urls=reference_images,
                        watermark=watermark_value,
                    )
                ),
                timeout=float(settings.TASK_TIMEOUT_SECONDS or 600),
            )
        except AppException:
            await self._mark_failed(task, "VIDEO_SUBMIT_FAILED", "视频任务提交失败")
            raise
        except asyncio.TimeoutError:
            message = f"视频提交超时（超过 {settings.TASK_TIMEOUT_SECONDS} 秒未返回）"
            await self._mark_failed(task, "VIDEO_SUBMIT_TIMEOUT", message)
            raise AIServiceException(message, error_code="VIDEO_SUBMIT_TIMEOUT", status_code=504)
        except Exception as exc:  # noqa: BLE001 - surface a user-friendly message
            message = f"视频任务提交失败：{exc}"
            await self._mark_failed(task, "VIDEO_SUBMIT_FAILED", message)
            raise AIServiceException(message, error_code="VIDEO_SUBMIT_FAILED", status_code=502) from exc

        db_status = _normalise_status(submitted.raw_status)
        metrics.task_created(provider.channel, task_type)
        patch = {
            "status": db_status,
            "external_task_id": str(submitted.external_id)[:100],
            "metadata": {"provider": provider.channel, "provider_submit": submitted.raw, "provider_status": submitted.raw_status},
            "input_params": {**input_params, "duration_seconds": input_params.get("duration_seconds")},
        }
        return self._update_task(task["id"], patch) or {**task, **patch}

    # ----------------------------------------------------------- task lifecycle
    async def get_task_status(self, task_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        response = supabase.table("video_tasks").select("*").eq("id", task_id).eq("user_id", user_id).execute()
        if not response.data:
            return None
        task = response.data[0]

        if task.get("status") in ACTIVE_STATUSES and task.get("external_task_id"):
            provider = get_provider(task.get("channel"))
            try:
                poll = await provider.get_video(task["external_task_id"])
            except Exception as exc:  # noqa: BLE001 - keep serving the stored row
                logger.error("Failed to poll task %s: %s", task_id, exc)
                update = {"error_code": "POLL_FAILED", "error_message": f"查询生成状态失败：{exc}"}
                updated = self._update_task(task_id, update)
                return updated or {**task, **update}

            db_status = _normalise_status(poll.status)
            update: Dict[str, Any] = {
                "status": db_status,
                "progress": int(poll.progress or 0),
                "metadata": {
                    **_metadata(task.get("metadata")),
                    "provider": provider.channel,
                    "provider_poll": poll.raw,
                },
            }

            if db_status == "completed" and poll.video_url:
                try:
                    saved = await self._persist_media(
                        provider,
                        poll.video_url,
                        f"{task_id}.mp4",
                        "video/mp4",
                        task,
                    )
                    update["output_urls"] = [saved["url"]]
                    update["metadata"]["stored"] = saved
                    if saved.get("warning"):
                        logger.warning("Task %s storage fallback: %s", task_id, saved["warning"])
                except Exception as exc:  # noqa: BLE001 - keep the provider URL visible
                    logger.error("Failed to persist video for task %s: %s", task_id, exc)
                    update["output_urls"] = [poll.video_url]
                    update["error_code"] = "STORAGE_FALLBACK"
                    update["error_message"] = f"结果已保留上游链接，长期存储失败：{exc}"
                update["progress"] = 100
                update["completed_at"] = _now()
                metrics.task_completed(provider.channel, str(task.get("task_type") or "unknown"))
            elif db_status == "failed":
                update["error_code"] = "UPSTREAM_FAILED"
                update["error_message"] = poll.error or "上游生成失败"
                update["completed_at"] = _now()
                metrics.task_failed(provider.channel, "UPSTREAM_FAILED")
                refunded = await self._refund_credits(task, "生成失败退还积分")
                if refunded is not None:
                    update["metadata"] = {**update["metadata"], **refunded}

            updated = self._update_task(task_id, update)
            return updated or {**task, **update}

        return task

    async def cancel_task(self, task_id: str, user_id: str) -> Dict[str, Any]:
        response = supabase.table("video_tasks").select("*").eq("id", task_id).eq("user_id", user_id).execute()
        if not response.data:
            raise TaskNotFoundException(task_id)
        task = response.data[0]

        if task.get("status") in TERMINAL_STATUSES:
            raise AppException(
                status_code=409,
                detail=f"任务已处于 {task['status']} 状态，无法取消",
                error_code="TASK_NOT_CANCELLABLE",
            )

        metadata = _metadata(task.get("metadata"))
        metadata["cancelled_at"] = _now()
        refunded = await self._refund_credits(task, "任务取消退还积分")
        if refunded is not None:
            metadata = refunded

        patch = {
            "status": "cancelled",
            "completed_at": _now(),
            "metadata": metadata,
            "error_code": "TASK_CANCELLED",
            "error_message": "任务已由用户取消",
        }
        metrics.task_cancelled(str(task.get("channel") or "unknown"))
        updated = self._update_task(task_id, patch)
        return updated or {**task, **patch}

    async def get_user_tasks(
        self,
        user_id: str,
        page: int = 1,
        limit: int = 20,
        status: Optional[str] = None,
        task_type: Optional[str] = None,
    ) -> Dict[str, Any]:
        offset = (page - 1) * limit

        query = supabase.table("video_tasks").select("*", count="exact").eq("user_id", user_id)
        if status:
            query = query.eq("status", status)
        if task_type:
            query = query.eq("task_type", task_type)

        response = query.order("created_at", desc=True).range(offset, offset + limit - 1).execute()

        return {
            "data": response.data,
            "total": response.count,
            "page": page,
            "limit": limit,
        }


_STATUS_MAP = {
    "pending": "pending",
    "queued": "queued",
    "processing": "processing",
    "in_progress": "processing",
    "running": "processing",
    "completed": "completed",
    "succeeded": "completed",
    "success": "completed",
    "failed": "failed",
    "error": "failed",
    "cancelled": "cancelled",
}


def _normalise_status(raw: Any) -> str:
    return _STATUS_MAP.get(str(raw or "").strip().lower(), "pending")


task_service = TaskService()
