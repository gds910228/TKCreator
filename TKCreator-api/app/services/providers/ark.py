"""
Ark (Volcengine 火山方舟) provider adapter.

Endpoints (base URL from ``ARK_BASE_URL``, default
``https://ark.cn-beijing.volces.com/api/v3``):

  * image (synchronous):  POST {base}/images/generations          -> data[].url
  * video submit (async): POST {base}/contents/generations/tasks  -> id
  * video poll:           GET  {base}/contents/generations/tasks/{id}
                          -> status + content.video_url

Video modes are mutually exclusive, mirroring the Ark ``content[].role`` semantics:

  * mode ``first_frame``      -> 1 image, role ``first_frame``
  * mode ``first_last``       -> 2 images, roles ``first_frame`` / ``last_frame``
  * mode ``reference_images`` -> N images, each role ``reference_image``

``watermark`` is always passed explicitly (never relying on an API default).
Durations are resolved through ``providers.durations`` (never hard-coded here).
"""

from __future__ import annotations

import logging
import math
import re
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.services.providers.base import (
    ImageGenRequest,
    ImageGenResult,
    VideoGenRequest,
    VideoSubmitResult,
    VideoPollResult,
)
from app.services.providers.durations import resolve_duration, supported_durations

logger = logging.getLogger(__name__)

DEFAULT_ARK_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3"
DEFAULT_ARK_IMAGE_MODEL = "doubao-seedream-5-0-pro-260628"
DEFAULT_ARK_VIDEO_MODEL = "doubao-seedance-2-0-mini-260615"

SUPPORTED_VIDEO_MODES = ("first_frame", "first_last", "reference_images")

# Ratio strings the Seedance 1.0 series accepts; unknown ratios are omitted so
# the model falls back to its own default rather than us sending a bad value.
_VIDEO_RATIOS = {"16:9", "9:16", "1:1", "4:3", "3:4", "21:9"}

# Seedream accepts an explicit "WIDTHxHEIGHT" value or a size preset, never an
# aspect-ratio id, while the product UI sends ratio ids. Resolve them to the
# model's 2K preset pixels so the requested ratio is preserved.
_IMAGE_SIZE_BY_RATIO = {
    "1:1": "2048x2048",
    "4:3": "2368x1776",
    "3:4": "1776x2368",
    "16:9": "2816x1584",
    "9:16": "1584x2816",
    "3:2": "2496x1664",
    "2:3": "1664x2496",
    "21:9": "3136x1344",
}
_IMAGE_SIZE_PRESETS = {"1K", "1.5K", "2K", "4K", "auto"}
_IMAGE_SIZE_PIXELS_RE = re.compile(r"^\d+x\d+$")


class ArkProvider:
    channel = "ark"

    def __init__(
        self,
        *,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        image_model: Optional[str] = None,
        video_model: Optional[str] = None,
        watermark_default: Optional[bool] = None,
        timeout: float = 300.0,
    ):
        if api_key is None or base_url is None or watermark_default is None:
            from app.config import settings  # lazy: keeps import cheap/testable

            if api_key is None:
                api_key = settings.ARK_API_KEY
            if base_url is None:
                base_url = settings.ARK_BASE_URL or DEFAULT_ARK_BASE_URL
            if image_model is None:
                image_model = settings.ARK_IMAGE_MODEL or DEFAULT_ARK_IMAGE_MODEL
            if video_model is None:
                video_model = settings.ARK_VIDEO_MODEL or DEFAULT_ARK_VIDEO_MODEL
            if watermark_default is None:
                watermark_default = bool(settings.GENERATION_WATERMARK)

        self.api_key = api_key
        self.base_url = (base_url or DEFAULT_ARK_BASE_URL).rstrip("/")
        self.image_model = image_model or DEFAULT_ARK_IMAGE_MODEL
        self.video_model = video_model or DEFAULT_ARK_VIDEO_MODEL
        self.watermark_default = bool(watermark_default)
        self.timeout = timeout

    # ------------------------------------------------------------------ image
    def _image_payload(self, request: ImageGenRequest) -> Dict[str, Any]:
        payload: Dict[str, Any] = {
            "model": request.model or self.image_model,
            "prompt": request.prompt,
            "size": _resolve_image_size(request.size),
            "response_format": "url",
            # Explicit, never left to the API default.
            "watermark": request.watermark if request.watermark is not None else self.watermark_default,
        }
        if request.reference_images:
            payload["image"] = list(request.reference_images)
        return payload

    async def generate_image(self, request: ImageGenRequest) -> ImageGenResult:
        url = f"{self.base_url}/images/generations"
        payload = self._image_payload(request)
        logger.info("[ARK] image request model=%s size=%s refs=%d watermark=%s",
                    payload["model"], payload["size"], len(request.reference_images),
                    payload["watermark"])
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(url, headers=self._headers(), json=payload)
            self._raise_for_status(response, "image generation")
            raw = response.json()
        return ImageGenResult(
            urls=_extract_image_urls(raw),
            raw=raw,
            provider_task_id=str(raw["id"]) if isinstance(raw, dict) and raw.get("id") else None,
        )

    # ------------------------------------------------------------------ video
    def _video_payload(self, request: VideoGenRequest) -> Dict[str, Any]:
        if request.mode not in SUPPORTED_VIDEO_MODES:
            raise ValueError(
                f"unsupported video mode {request.mode!r}; expected one of {SUPPORTED_VIDEO_MODES}"
            )

        model = request.model or self.video_model
        duration = resolve_duration(model, request.duration_seconds)

        content: List[Dict[str, Any]] = []
        if request.prompt:
            content.append({"type": "text", "text": request.prompt})
        content.extend(_build_image_content(request))

        ratio, resolution = _parse_video_size(request.size)

        payload: Dict[str, Any] = {
            "model": model,
            "content": content,
            "duration": duration,
            # Explicit, never left to the API default.
            "watermark": request.watermark if request.watermark is not None else self.watermark_default,
        }
        if ratio:
            payload["ratio"] = ratio
        if resolution:
            payload["resolution"] = resolution
        return payload

    async def submit_video(self, request: VideoGenRequest) -> VideoSubmitResult:
        url = f"{self.base_url}/contents/generations/tasks"
        payload = self._video_payload(request)
        logger.info("[ARK] video submit model=%s mode=%s duration=%s watermark=%s",
                    payload["model"], request.mode, payload["duration"], payload["watermark"])
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(url, headers=self._headers(), json=payload)
            self._raise_for_status(response, "video submission")
            raw = response.json()
        external_id = str(raw.get("id")) if isinstance(raw, dict) and raw.get("id") is not None else ""
        return VideoSubmitResult(
            external_id=external_id,
            raw_status=str(raw.get("status", "queued")) if isinstance(raw, dict) else "queued",
            raw=raw if isinstance(raw, dict) else {"raw": raw},
        )

    async def get_video(self, external_id: str) -> VideoPollResult:
        url = f"{self.base_url}/contents/generations/tasks/{external_id}"
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.get(url, headers=self._headers())
            self._raise_for_status(response, "video status")
            raw = response.json()
        return _map_ark_poll(raw)

    # ------------------------------------------------------------------ file
    async def download(self, url: str) -> bytes:
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.get(url)
            response.raise_for_status()
            return response.content

    # --------------------------------------------------------------- helpers
    def _headers(self) -> Dict[str, str]:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    @staticmethod
    def _raise_for_status(response: httpx.Response, what: str) -> None:
        if response.status_code >= 400:
            logger.error("[ARK] %s failed: HTTP %s: %s", what, response.status_code, response.text)
        response.raise_for_status()

    def supported_durations(self, model: Optional[str] = None) -> Tuple[int, ...]:
        return supported_durations(model or self.video_model)


# --------------------------------------------------------------------- helpers
def _extract_image_urls(raw: Any) -> List[str]:
    urls: List[str] = []
    if isinstance(raw, dict):
        data = raw.get("data")
        if isinstance(data, list):
            for item in data:
                if isinstance(item, dict) and item.get("url"):
                    urls.append(item["url"])
    return urls


def _build_image_content(request: VideoGenRequest) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []

    def _img(url: str, role: str) -> Dict[str, Any]:
        return {"type": "image_url", "image_url": {"url": url}, "role": role}

    if request.mode == "first_frame":
        if not request.first_frame_url:
            raise ValueError("mode 'first_frame' requires first_frame_url")
        items.append(_img(request.first_frame_url, "first_frame"))
    elif request.mode == "first_last":
        if not request.first_frame_url:
            raise ValueError("mode 'first_last' requires first_frame_url")
        items.append(_img(request.first_frame_url, "first_frame"))
        if request.last_frame_url:
            items.append(_img(request.last_frame_url, "last_frame"))
    elif request.mode == "reference_images":
        if not request.reference_image_urls:
            raise ValueError("mode 'reference_images' requires reference_image_urls")
        for url in request.reference_image_urls:
            items.append(_img(url, "reference_image"))
    return items


def _resolve_image_size(size: Optional[str]) -> str:
    """Map the product's size input to a Seedream ``size`` value.

    Accepts an aspect-ratio id ("1:1"), an explicit "WIDTHxHEIGHT" value or a
    size preset ("2K"). Anything else is rejected here rather than forwarded to
    the API, so a bad value never turns into an opaque upstream error.
    """
    value = str(size or "").strip()
    if not value:
        return _IMAGE_SIZE_BY_RATIO["1:1"]
    if value in _IMAGE_SIZE_BY_RATIO:
        return _IMAGE_SIZE_BY_RATIO[value]
    if value in _IMAGE_SIZE_PRESETS or _IMAGE_SIZE_PIXELS_RE.match(value):
        return value
    raise ValueError(
        f"unsupported image size {size!r}; expected WIDTHxHEIGHT, a size preset "
        f"{sorted(_IMAGE_SIZE_PRESETS)} or an aspect ratio {sorted(_IMAGE_SIZE_BY_RATIO)}"
    )


def _parse_video_size(size: str) -> Tuple[Optional[str], Optional[str]]:
    """Best-effort map of a generic ``size`` string to Ark (ratio, resolution).

    Accepts an explicit ratio ("16:9"), an explicit resolution bucket ("720p"),
    or pixel dimensions ("1280x720"). Unknown shapes return (None, None), in which
    case both keys are omitted and the model uses its own default.
    """
    if not size:
        return None, None
    value = str(size).strip().lower()

    if value in _VIDEO_RATIOS:
        return value, None

    if value.endswith("p") and value[:-1].isdigit():
        bucket = f"{value[:-1]}p"
        return ("16:9" if bucket in ("480p", "720p", "1080p") else None), bucket

    if "x" in value:
        try:
            w_str, h_str = value.split("x", 1)
            w, h = int(w_str), int(h_str)
        except (ValueError, TypeError):
            return None, None
        ratio = _pixel_ratio(w, h)
        resolution = _resolution_bucket(h)
        return ratio, resolution

    return None, None


def _pixel_ratio(w: int, h: int) -> Optional[str]:
    g = math.gcd(w, h)
    ratio = f"{w // g}:{h // g}"
    if ratio in _VIDEO_RATIOS:
        return ratio
    # normalise common long forms
    if ratio == "12:7" or ratio == "32:18":
        return "16:9"
    return None


def _resolution_bucket(height: int) -> Optional[str]:
    if height >= 1080:
        return "1080p"
    if height >= 720:
        return "720p"
    if height >= 480:
        return "480p"
    return None


# ark task status -> provider status vocabulary
_ARK_STATUS_MAP = {
    "queued": "queued",
    "pending": "queued",
    "running": "processing",
    "processing": "processing",
    "succeeded": "completed",
    "success": "completed",
    "completed": "completed",
    "failed": "failed",
    "expired": "failed",
    "cancelled": "failed",
}


def _map_ark_poll(raw: Any) -> VideoPollResult:
    if not isinstance(raw, dict):
        return VideoPollResult(status="pending", raw={"raw": raw})

    status = _ARK_STATUS_MAP.get(str(raw.get("status", "")).lower(), "pending")
    video_url = None
    content = raw.get("content")
    if isinstance(content, dict):
        video_url = content.get("video_url") or content.get("url")
    if not video_url:
        video_url = raw.get("video_url")

    error = None
    err = raw.get("error")
    if isinstance(err, dict):
        error = err.get("message") or err.get("code")
    elif isinstance(err, str):
        error = err

    progress = raw.get("progress")
    if not isinstance(progress, int):
        progress = 100 if status == "completed" else 0

    return VideoPollResult(status=status, video_url=video_url, progress=progress, error=error, raw=raw)


__all__ = [
    "ArkProvider",
    "DEFAULT_ARK_BASE_URL",
    "DEFAULT_ARK_IMAGE_MODEL",
    "DEFAULT_ARK_VIDEO_MODEL",
    "SUPPORTED_VIDEO_MODES",
]
