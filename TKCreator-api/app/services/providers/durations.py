"""
Video duration tables for Ark (Volcengine) video models.

Durations are model-specific and must never be hard-coded in the provider: the
provider asks this module which integer second values a model accepts.

Sources (checked via ``arkcli models get <model>`` / official Ark docs):
  * ``doubao-seedance-2-0-mini-260615`` -> limits.duration "4-15s", 480P/720P, 24 fps
  * Seedance 1.0 Pro / Pro Fast -> duration 2~12 seconds, 24 fps, mp4 (retired:
    no longer callable, kept here for historical rows)
"""

from __future__ import annotations

from typing import Dict, Tuple

# Explicit allowed-second sets per model id. Seedance 2.0 mini accepts every
# integer second in the inclusive range 4..15; retired Seedance 1.0 Pro / Pro
# Fast accepted 2..12.
_ALLOWED_SECONDS_BY_MODEL: Dict[str, Tuple[int, ...]] = {
    "doubao-seedance-2-0-mini-260615": tuple(range(4, 16)),
    "doubao-seedance-1-0-pro-fast": tuple(range(2, 13)),
    "doubao-seedance-1-0-pro-fast-251015": tuple(range(2, 13)),
    "doubao-seedance-1-0-pro": tuple(range(2, 13)),
    "doubao-seedance-1-0-pro-250528": tuple(range(2, 13)),
}

# Conservative fallback used only for Ark video models that are not (yet) listed
# above. Kept identical to the Seedance 1.0 range to avoid sending an unsupported
# value; callers can override by extending the table above.
_DEFAULT_ALLOWED_SECONDS: Tuple[int, ...] = tuple(range(2, 13))


def supported_durations(model: str) -> Tuple[int, ...]:
    """Return the tuple of allowed integer durations (seconds) for ``model``."""
    return _ALLOWED_SECONDS_BY_MODEL.get(model, _DEFAULT_ALLOWED_SECONDS)


def is_supported_duration(model: str, duration: int) -> bool:
    return int(duration) in supported_durations(model)


def validate_duration(model: str, duration: int) -> int:
    """Return ``duration`` if allowed, else raise ``ValueError``.

    Use this when an out-of-range request must be rejected rather than silently
    adjusted.
    """
    allowed = supported_durations(model)
    value = int(duration)
    if value not in allowed:
        raise ValueError(
            f"duration {value}s is not supported by model {model}; "
            f"allowed values are {allowed[0]}..{allowed[-1]}s"
        )
    return value


def resolve_duration(model: str, duration: int | None) -> int:
    """Normalise a requested duration for ``model``.

    * ``None`` -> the model's minimum allowed duration.
    * in-range -> the requested value.
    * out-of-range -> clamped to the nearest allowed value (never rejected) so a
      slightly-off UI value still produces a video.
    """
    allowed = supported_durations(model)
    if duration is None:
        return allowed[0]
    value = int(duration)
    if value in allowed:
        return value
    if value < allowed[0]:
        return allowed[0]
    if value > allowed[-1]:
        return allowed[-1]
    return min(allowed, key=lambda a: abs(a - value))


__all__ = [
    "supported_durations",
    "is_supported_duration",
    "validate_duration",
    "resolve_duration",
]
