"""
Pluggable generation-channel providers.

This package abstracts the third-party generation channels (rabbit = api.tu-zi.com,
ark = Volcengine Ark) behind a single interface defined in ``base.py``. The active
provider for a task is resolved by ``registry.get_provider``.
"""

from app.services.providers.base import (
    GenerationProvider,
    ImageGenRequest,
    ImageGenResult,
    VideoGenRequest,
    VideoSubmitResult,
    VideoPollResult,
)
from app.services.providers.registry import get_provider, get_provider_for_channel

__all__ = [
    "GenerationProvider",
    "ImageGenRequest",
    "ImageGenResult",
    "VideoGenRequest",
    "VideoSubmitResult",
    "VideoPollResult",
    "get_provider",
    "get_provider_for_channel",
]
