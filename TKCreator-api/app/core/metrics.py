"""Application metrics pushed to the platform-provided VMP workspace.

The Builder project's observability pipeline is not configured for this
repository, so task outcomes are exposed through the VMP (Managed Prometheus)
workspace created for this project. Writes use the standard Prometheus
remote-write protocol; the protobuf and snappy encodings are implemented here
with the standard library only, so the API has no extra dependency.

Metrics pushed (all counters):
  tkcreator_task_created_total{channel,type}
  tkcreator_task_completed_total{channel,type}
  tkcreator_task_failed_total{channel,reason}
  tkcreator_task_cancelled_total{channel}
  tkcreator_credits_refunded_total{channel}

Push failures never affect the request: they are logged at debug level.
"""

from __future__ import annotations

import logging
import os
import struct
import threading
import time
import urllib.request

logger = logging.getLogger(__name__)

DEFAULT_JOB = "tkcreator-api"


# --------------------------------------------------------------------- encoding
def _varint(value: int) -> bytes:
    out = bytearray()
    while True:
        byte = value & 0x7F
        value >>= 7
        if value:
            out.append(byte | 0x80)
        else:
            out.append(byte)
            return bytes(out)


def _tag(field: int, wire: int) -> bytes:
    return _varint((field << 3) | wire)


def _length_delimited(field: int, payload: bytes) -> bytes:
    return _tag(field, 2) + _varint(len(payload)) + payload


def _string(field: int, value: str) -> bytes:
    return _length_delimited(field, value.encode("utf-8"))


def _double(field: int, value: float) -> bytes:
    return _tag(field, 1) + struct.pack("<d", float(value))


def _int64(field: int, value: int) -> bytes:
    return _tag(field, 0) + _varint(int(value))


def encode_timeseries(metric: str, labels: dict, value: float, timestamp_ms: int) -> bytes:
    series = b""
    for name, label_value in list(labels.items()) + [("__name__", metric)]:
        series += _length_delimited(1, _string(1, str(name)) + _string(2, str(label_value)))
    series += _length_delimited(2, _double(1, float(value)) + _int64(2, int(timestamp_ms)))
    return series


def encode_write_request(series: list) -> bytes:
    body = b""
    for item in series:
        body += _length_delimited(1, item)
    return body


def snappy_compress(data: bytes) -> bytes:
    """Snappy block format using literal-only chunks (valid, uncompressed)."""
    out = bytearray(_varint(len(data)))
    remaining = data
    while remaining:
        chunk = remaining[:60000]
        remaining = remaining[len(chunk):]
        length = len(chunk)
        if length <= 60:
            out.append((length - 1) << 2)
        elif length <= 0x100:
            out.append(60 << 2)
            out.append(length - 1)
        elif length <= 0x10000:
            out.append(61 << 2)
            out += struct.pack("<H", length - 1)
        else:
            out.append(62 << 2)
            out += struct.pack("<I", length - 1)[:3]
        out += chunk
    return bytes(out)


# ------------------------------------------------------------------------ client
def _setting(name: str, default: str = "") -> str:
    """Read a platform value from settings first, falling back to the environment."""
    try:
        from app.config import settings

        value = getattr(settings, name, None)
    except Exception:  # noqa: BLE001 - metrics must not depend on config import order
        value = None
    return str(value or os.environ.get(name) or default)


def _write_endpoint() -> str:
    endpoint = _setting("VMP_WRITE_ENDPOINT")
    if not endpoint:
        return ""
    endpoint = endpoint.rstrip("/")
    return endpoint if endpoint.endswith("/api/v1/write") else endpoint + "/api/v1/write"


def _sanitize(value: str) -> str:
    return str(value).replace("\\", "_").replace('"', "_").replace("\n", "_").replace(" ", "_") or "-"


def push_counter(metric: str, labels: dict | None = None, value: float = 1.0) -> None:
    """Fire-and-forget counter push; never raises and never blocks the caller."""
    endpoint = _write_endpoint()
    token = _setting("VMP_BEARER_TOKEN")
    if not endpoint or not token:
        return

    payload = snappy_compress(
        encode_write_request(
            [
                encode_timeseries(
                    metric,
                    {"job": _setting("VMP_JOB", DEFAULT_JOB) or DEFAULT_JOB,
                     **{key: _sanitize(val) for key, val in (labels or {}).items()}},
                    value,
                    int(time.time() * 1000),
                )
            ]
        )
    )

    def _send() -> None:
        try:
            request = urllib.request.Request(
                endpoint,
                data=payload,
                headers={
                    "Authorization": "Bearer " + token,
                    "Content-Type": "application/x-protobuf",
                    "Content-Encoding": "snappy",
                    "X-Prometheus-Remote-Write-Version": "0.1.0",
                },
                method="POST",
            )
            with urllib.request.urlopen(request, timeout=8) as response:
                response.read()
        except Exception as exc:  # noqa: BLE001 - metrics must never break a request
            logger.debug("metric push failed for %s: %s", metric, exc)

    threading.Thread(target=_send, daemon=True).start()


def task_created(channel: str, task_type: str) -> None:
    push_counter("tkcreator_task_created_total", {"channel": channel, "type": task_type})


def task_completed(channel: str, task_type: str) -> None:
    push_counter("tkcreator_task_completed_total", {"channel": channel, "type": task_type})


def task_failed(channel: str, reason: str) -> None:
    push_counter("tkcreator_task_failed_total", {"channel": channel, "reason": reason})


def task_cancelled(channel: str) -> None:
    push_counter("tkcreator_task_cancelled_total", {"channel": channel})


def credits_refunded(channel: str) -> None:
    push_counter("tkcreator_credits_refunded_total", {"channel": channel})
