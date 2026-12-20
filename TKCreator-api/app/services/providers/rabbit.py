"""
Rabbit (api.tu-zi.com) provider adapter.

COMPATIBILITY RED LINE (see docs/ADAPTER_CONTRACT.md §3)
--------------------------------------------------------
This adapter MUST keep the existing rabbit behaviour byte-for-byte identical to
before the refactor. To guarantee that, it delegates every request to the
existing ``AIGenerationService`` methods and never adds new fields:

  * image  -> ``generate_image`` / ``generate_image_flux`` (endpoint + payload shape
              chosen exactly like before, including the Flux-only header path)
  * video  -> ``generate_video``   (multipart hand-encoding, size map, and the
              "which models send ``seconds``" branch are untouched)
  * status -> ``get_task_status``
  * file   -> ``download_file``

In particular this provider NEVER sends ``watermark`` (or any other new field)
to rabbit: ``VideoGenRequest.watermark`` / ``ImageGenRequest.watermark`` are
deliberately ignored here.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from app.services.ai_generation_service import ai_service, AIGenerationService
from app.services.providers.base import (
    ImageGenRequest,
    ImageGenResult,
    VideoGenRequest,
    VideoSubmitResult,
    VideoPollResult,
)

logger = logging.getLogger(__name__)


class RabbitProvider:
    """Adapter exposing ``AIGenerationService`` through the provider contract."""

    channel = "rabbit"

    def __init__(self, service: Optional[AIGenerationService] = None):
        # Default to the module-level singleton created at import time, exactly
        # as the pre-refactor task_service used it.
        self._service = service or ai_service

    # ------------------------------------------------------------------ image
    async def generate_image(self, request: ImageGenRequest) -> ImageGenResult:
        # Replicate the pre-refactor dispatch logic verbatim: Flux models hit the
        # Flux-native endpoint/headers via ``generate_image_flux``; everything
        # else uses ``generate_image`` (Nano-Banana endpoint). ``generate_image``
        # itself also dispatches to Flux internally, so either path is identical;
        # we call both methods explicitly to keep the contract mapping obvious.
        if self._service._is_flux_model(request.model):
            raw = await self._service.generate_image_flux(
                prompt=request.prompt,
                model=request.model,
                size=request.size,
                input_reference_urls=request.reference_images or None,
            )
        else:
            raw = await self._service.generate_image(
                prompt=request.prompt,
                model=request.model,
                size=request.size,
                input_reference_urls=request.reference_images or None,
            )
        return ImageGenResult(urls=_extract_image_urls(raw), raw=raw)

    # ------------------------------------------------------------------ video
    async def submit_video(self, request: VideoGenRequest) -> VideoSubmitResult:
        # rabbit only understands a single ``input_reference`` image. Preserve the
        # pre-refactor behaviour (a single URL passed straight through, no role
        # semantics, no extra fields).
        input_reference_url = _pick_rabbit_reference(request)
        seconds = str(request.duration_seconds) if request.duration_seconds is not None else "10"

        raw = await self._service.generate_video(
            prompt=request.prompt,
            model=request.model,
            seconds=seconds,
            size=request.size,
            input_reference_url=input_reference_url,
        )
        external_id = str(raw.get("id")) if raw.get("id") is not None else ""
        return VideoSubmitResult(
            external_id=external_id,
            raw_status=str(raw.get("status", "pending")),
            raw=raw,
        )

    async def get_video(self, external_id: str) -> VideoPollResult:
        raw = await self._service.get_task_status(external_id)
        return _map_rabbit_poll(raw)

    async def download(self, url: str) -> bytes:
        return await self._service.download_file(url)


# --------------------------------------------------------------------- helpers
_RABBIT_DEFAULT_SECONDS = "10"


def _pick_rabbit_reference(request: VideoGenRequest) -> Optional[str]:
    """Collapse the rich ark-style request down to rabbit's single reference URL."""
    if request.first_frame_url:
        return request.first_frame_url
    if request.reference_image_urls:
        return request.reference_image_urls[0]
    if request.last_frame_url:
        return request.last_frame_url
    return None


def _extract_image_urls(raw: Any) -> list:
    urls: list = []
    if isinstance(raw, dict):
        data = raw.get("data")
        if isinstance(data, list):
            for item in data:
                if isinstance(item, dict) and item.get("url"):
                    urls.append(item["url"])
    return urls


# rabbit task status values -> provider status vocabulary
_RABBIT_STATUS_MAP = {
    "pending": "pending",
    "queued": "queued",
    "in_progress": "processing",
    "processing": "processing",
    "running": "processing",
    "completed": "completed",
    "succeeded": "completed",
    "success": "completed",
    "failed": "failed",
    "error": "failed",
    "cancelled": "failed",
}


def _map_rabbit_poll(raw: Any) -> VideoPollResult:
    if not isinstance(raw, dict):
        return VideoPollResult(status="pending", raw={"raw": raw})

    status = _RABBIT_STATUS_MAP.get(str(raw.get("status", "")).lower(), "pending")
    video_url = raw.get("video_url") or raw.get("url")
    if not video_url:
        data = raw.get("data")
        if isinstance(data, dict):
            video_url = data.get("video_url") or data.get("url")
    progress = raw.get("progress")
    if not isinstance(progress, int):
        progress = 0
    return VideoPollResult(
        status=status,
        video_url=video_url,
        progress=progress,
        error=raw.get("error") or raw.get("error_message"),
        raw=raw,
    )


__all__ = ["RabbitProvider"]
