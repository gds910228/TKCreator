"""
Provider registry: resolve a generation channel name to a provider instance.

``get_provider(None)`` uses ``settings.GENERATION_DEFAULT_CHANNEL`` (default
``"rabbit"``). An unknown channel raises ``AppException`` with HTTP 400.
"""

from __future__ import annotations

from typing import Optional

from app.core.exceptions import AppException
from app.services.providers.base import GenerationProvider

SUPPORTED_CHANNELS = ("rabbit", "ark")


def get_provider(channel: Optional[str] = None) -> GenerationProvider:
    if channel is None:
        from app.config import settings  # lazy import

        channel = settings.GENERATION_DEFAULT_CHANNEL or "rabbit"
    channel = str(channel).strip().lower()

    if channel == "rabbit":
        from app.services.providers.rabbit import RabbitProvider

        return RabbitProvider()
    if channel == "ark":
        from app.services.providers.ark import ArkProvider

        return ArkProvider()

    raise AppException(
        status_code=400,
        detail=f"Unknown generation channel: {channel!r}; supported: {list(SUPPORTED_CHANNELS)}",
        error_code="UNKNOWN_CHANNEL",
    )


# Alias kept for callers that prefer an explicit name.
get_provider_for_channel = get_provider


__all__ = ["get_provider", "get_provider_for_channel", "SUPPORTED_CHANNELS"]
