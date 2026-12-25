"""
Generation channel provider contract (v1).

See ``docs/ADAPTER_CONTRACT.md`` for the authoritative interface. Provider
implementations (rabbit, ark) must conform to ``GenerationProvider`` and return
the dataclasses declared here.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, List, Optional, Protocol, runtime_checkable


@dataclass
class ImageGenRequest:
    prompt: str
    model: str
    size: str
    # URL or dataURL strings.
    reference_images: List[str] = field(default_factory=list)
    # None = provider applies its own explicit default.
    watermark: Optional[bool] = None


@dataclass
class ImageGenResult:
    urls: List[str]
    raw: dict
    provider_task_id: Optional[str] = None


@dataclass
class VideoGenRequest:
    prompt: str
    model: str
    size: str
    # "first_frame" | "first_last" | "reference_images"
    mode: str
    # Must fall within the model's allowed set; None = provider picks the model minimum.
    duration_seconds: Optional[int] = None
    first_frame_url: Optional[str] = None
    last_frame_url: Optional[str] = None
    reference_image_urls: List[str] = field(default_factory=list)
    watermark: Optional[bool] = None


@dataclass
class VideoSubmitResult:
    external_id: str
    raw_status: str
    raw: dict


@dataclass
class VideoPollResult:
    # pending | queued | processing | completed | failed
    status: str
    video_url: Optional[str] = None
    progress: int = 0
    error: Optional[str] = None
    raw: dict = field(default_factory=dict)


@runtime_checkable
class GenerationProvider(Protocol):
    channel: str

    async def generate_image(self, request: ImageGenRequest) -> ImageGenResult: ...

    async def submit_video(self, request: VideoGenRequest) -> VideoSubmitResult: ...

    async def get_video(self, external_id: str) -> VideoPollResult: ...

    async def download(self, url: str) -> bytes: ...


__all__ = [
    "ImageGenRequest",
    "ImageGenResult",
    "VideoGenRequest",
    "VideoSubmitResult",
    "VideoPollResult",
    "GenerationProvider",
]
