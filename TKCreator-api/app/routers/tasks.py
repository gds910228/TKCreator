import uuid as uuid_module
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.exceptions import AppException
from app.core.security import get_current_user
from app.schemas.task import CreateTaskRequest, TaskResponse
from app.services.providers.registry import SUPPORTED_CHANNELS
from app.services.task_service import task_service

router = APIRouter()

# Paths are registered without the trailing slash so a POST to
# "/api/v1/tasks" is served directly instead of answering a 307 redirect
# (which is fragile through cross-origin proxies). The slash variant stays
# available for older callers but is kept out of the OpenAPI schema.


def _is_uuid(value: str) -> bool:
    """Guard primary-key lookups: a malformed task id answers 404, not 500."""
    try:
        uuid_module.UUID(str(value))
        return True
    except (ValueError, AttributeError, TypeError):
        return False


def _as_bool(value, default: Optional[bool] = None) -> Optional[bool]:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in ("1", "true", "yes", "on")


@router.post("", response_model=TaskResponse)
@router.post("/", response_model=TaskResponse, include_in_schema=False)
async def create_task(
    request: CreateTaskRequest,
    current_user: dict = Depends(get_current_user),
):
    """Create a new generation task (video or image).

    ``input_params.channel`` selects the generation channel ("rabbit" keeps the
    original third-party behaviour, "ark" uses Volcengine Ark).
    """
    params = request.input_params or {}
    channel = params.get("channel") or None
    watermark = _as_bool(params.get("watermark"))
    task_type = request.task_type

    try:
        if task_type in ("video_model", "one_click", "viral_clone"):
            aspect_ratio = params.get("aspect_ratio", "16:9")
            size = "1280x720"
            if aspect_ratio == "9:16":
                size = "720x1280"

            reference_image_urls = params.get("reference_image_urls") or []
            if isinstance(reference_image_urls, str):
                reference_image_urls = [reference_image_urls]

            # The front-end may send the role-tagged form; keep every url.
            for item in params.get("reference_images") or []:
                if isinstance(item, dict) and item.get("url"):
                    reference_image_urls.append(item["url"])
                elif isinstance(item, str):
                    reference_image_urls.append(item)

            duration_seconds = params.get("duration_seconds")
            if duration_seconds is None:
                duration_seconds = params.get("mode_duration_seconds")
            if duration_seconds is not None:
                try:
                    duration_seconds = int(float(str(duration_seconds)))
                except (TypeError, ValueError):
                    duration_seconds = None

            return await task_service.create_video_task(
                user_id=current_user["id"],
                prompt=params.get("prompt", ""),
                model=request.model,
                seconds=str(params.get("duration", "10")),
                size=size,
                input_reference_url=params.get("input_reference_url")
                or params.get("product_image_url"),
                channel=channel,
                watermark=watermark,
                task_type=task_type,
                mode=params.get("mode"),
                first_frame_url=params.get("first_frame_url"),
                last_frame_url=params.get("last_frame_url"),
                reference_image_urls=reference_image_urls or None,
                duration_seconds=duration_seconds,
            )

        if task_type == "image_model":
            return await task_service.create_image_task(
                user_id=current_user["id"],
                prompt=params.get("prompt", ""),
                model=request.model,
                size=params.get("size", "1:1"),
                quantity=int(params.get("quantity", 1) or 1),
                input_reference_urls=params.get("input_reference_urls"),
                channel=channel,
                watermark=watermark,
                task_type=task_type,
            )

        raise HTTPException(status_code=400, detail=f"Invalid task type: {task_type}")

    except AppException:
        # Typed errors (insufficient credits, provider errors) carry their own
        # status code and are rendered by the global exception handler.
        raise
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        import logging

        logging.exception("Unexpected error in create_task")
        raise HTTPException(status_code=500, detail=f"创建任务失败：{exc}") from exc


@router.get("", response_model=dict)
@router.get("/", response_model=dict, include_in_schema=False)
async def get_tasks(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    channel: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    """Get the current user's tasks (newest first)."""
    try:
        result = await task_service.get_user_tasks(
            user_id=current_user["id"],
            page=page,
            limit=limit,
            status=status,
            task_type=task_type,
        )
    except AppException:
        raise
    except Exception as exc:  # noqa: BLE001
        import logging

        logging.exception("Unexpected error in get_tasks")
        raise HTTPException(status_code=500, detail=f"获取任务列表失败：{exc}") from exc

    if channel:
        result["data"] = [row for row in result["data"] if row.get("channel") == channel]
    return result


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(task_id: str, current_user: dict = Depends(get_current_user)):
    """Get task details and result (also refreshes long-running tasks)."""
    if not _is_uuid(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    try:
        task = await task_service.get_task_status(task_id, current_user["id"])
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        return task
    except HTTPException:
        raise
    except AppException:
        raise
    except Exception as exc:  # noqa: BLE001
        import logging

        logging.exception("Unexpected error in get_task")
        raise HTTPException(status_code=500, detail=f"获取任务状态失败：{exc}") from exc


@router.get("/{task_id}/status", response_model=dict)
async def get_task_status_endpoint(task_id: str, current_user: dict = Depends(get_current_user)):
    """Lightweight task status for polling."""
    if not _is_uuid(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    try:
        task = await task_service.get_task_status(task_id, current_user["id"])
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        return {
            "id": task.get("id"),
            "status": task.get("status"),
            "progress": task.get("progress", 0),
            "output_urls": task.get("output_urls", []),
            "error_message": task.get("error_message"),
            "error_code": task.get("error_code"),
            "channel": task.get("channel"),
        }
    except HTTPException:
        raise
    except AppException:
        raise
    except Exception as exc:  # noqa: BLE001
        import logging

        logging.exception("Unexpected error in get_task_status")
        raise HTTPException(status_code=500, detail=f"获取任务状态失败：{exc}") from exc


@router.delete("/{task_id}", response_model=TaskResponse)
async def cancel_task(task_id: str, current_user: dict = Depends(get_current_user)):
    """Cancel a pending/queued/processing task and refund its credits."""
    if not _is_uuid(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    try:
        return await task_service.cancel_task(task_id, current_user["id"])
    except AppException:
        raise
    except Exception as exc:  # noqa: BLE001
        import logging

        logging.exception("Unexpected error in cancel_task")
        raise HTTPException(status_code=500, detail=f"取消任务失败：{exc}") from exc


@router.get("/channels/available", response_model=dict, include_in_schema=False)
async def list_channels(current_user: dict = Depends(get_current_user)):
    """Channels this deployment accepts (kept for diagnostics)."""
    return {"channels": list(SUPPORTED_CHANNELS)}
