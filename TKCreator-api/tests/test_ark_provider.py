"""
Ark (火山方舟) provider tests.

Covers: image sync request shape (explicit watermark + reference image),
video submit request body & role semantics for the three mutually-exclusive
modes, duration tables/validation, and poll status mapping.

httpx is intercepted; no network access and no model activation is required.
"""

from __future__ import annotations

import asyncio
import os
import sys
import types
from pathlib import Path

import pytest

_API_ROOT = Path(__file__).resolve().parents[1]


def _ensure_app_namespace_package() -> None:
    if str(_API_ROOT) not in sys.path:
        sys.path.insert(0, str(_API_ROOT))
    existing = sys.modules.get("app")
    if existing is not None and getattr(existing, "__file__", None):
        for name in [n for n in list(sys.modules) if n == "app" or n.startswith("app.")]:
            del sys.modules[name]
    if "app" not in sys.modules:
        pkg = types.ModuleType("app")
        pkg.__path__ = [str(_API_ROOT / "app")]
        sys.modules["app"] = pkg


_ensure_app_namespace_package()

os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "dev-anon")
os.environ.setdefault("SUPABASE_SERVICE_KEY", "dev-service")
os.environ.setdefault("SUPABASE_DB_URL", "postgresql://dev/dev")
os.environ.setdefault("JWT_SECRET", "dev-secret")

import httpx  # noqa: E402

from app.services.providers.ark import ArkProvider  # noqa: E402
from app.services.providers.base import ImageGenRequest, VideoGenRequest  # noqa: E402
from app.services.providers import durations  # noqa: E402
from app.core.exceptions import AppException  # noqa: E402

BASE = "https://ark.cn-beijing.volces.com/api/v3"
IMAGE_MODEL = "doubao-seedream-5-0-pro-260628"
VIDEO_MODEL = "doubao-seedance-2-0-mini-260615"


# --------------------------------------------------------------------- fakes
class FakeResponse:
    def __init__(self, json_data=None, status_code=200, text="", content=b"video-bytes"):
        self._json = json_data if json_data is not None else {}
        self.status_code = status_code
        self.text = text
        self.content = content

    def json(self):
        return self._json

    def raise_for_status(self):
        if self.status_code >= 400:
            raise httpx.HTTPStatusError(
                "error", request=httpx.Request("GET", "http://fake"), response=self
            )


class RecordingAsyncClient:
    CALLS: list = []
    RESPONSE_JSON: dict = {}

    def __init__(self, *args, **kwargs):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return False

    def _record(self, method, url, headers, json_body):
        self.CALLS.append({"method": method, "url": str(url),
                           "headers": dict(headers or {}), "json": json_body})
        return FakeResponse(json_data=self.RESPONSE_JSON)

    async def post(self, url, headers=None, json=None, **kwargs):
        return self._record("POST", url, headers, json)

    async def get(self, url, headers=None, **kwargs):
        return self._record("GET", url, headers, None)


@pytest.fixture
def rec(monkeypatch):
    RecordingAsyncClient.CALLS = []
    RecordingAsyncClient.RESPONSE_JSON = {}
    monkeypatch.setattr(httpx, "AsyncClient", RecordingAsyncClient)
    return RecordingAsyncClient


def _run(coro):
    return asyncio.run(coro)


def _provider(**kw):
    defaults = dict(api_key="test-key", base_url=BASE, image_model=IMAGE_MODEL,
                    video_model=VIDEO_MODEL, watermark_default=False)
    defaults.update(kw)
    return ArkProvider(**defaults)


def _post(calls):
    return [c for c in calls if c["method"] == "POST"][0]


def _image_payload(refs=None, watermark=None, size="2K"):
    return _provider()._image_payload(ImageGenRequest(
        prompt="一朵花", model="", size=size, reference_images=refs or [], watermark=watermark))


# ----------------------------------------------------------- durations table
def test_supported_durations_seedance_2_0_mini():
    assert durations.supported_durations(VIDEO_MODEL) == tuple(range(4, 16))


def test_validate_duration_rejects_out_of_range():
    assert durations.validate_duration(VIDEO_MODEL, 5) == 5
    with pytest.raises(ValueError):
        durations.validate_duration(VIDEO_MODEL, 16)
    with pytest.raises(ValueError):
        durations.validate_duration(VIDEO_MODEL, 3)


def test_resolve_duration_defaults_to_min_and_clamps():
    assert durations.resolve_duration(VIDEO_MODEL, None) == 4
    assert durations.resolve_duration(VIDEO_MODEL, 5) == 5
    assert durations.resolve_duration(VIDEO_MODEL, 99) == 15
    assert durations.resolve_duration(VIDEO_MODEL, 0) == 4


# --------------------------------------------------------------- image shape
def test_image_payload_passes_watermark_explicitly():
    # explicit True wins over the provider default (False)
    assert _image_payload(watermark=True)["watermark"] is True
    # explicit False also wins
    assert _image_payload(watermark=False)["watermark"] is False
    # None -> provider default
    assert _image_payload(watermark=None)["watermark"] is False
    assert _provider(watermark_default=True)._image_payload(
        ImageGenRequest(prompt="x", model="", size="2K"))["watermark"] is True


def test_image_payload_fields_and_reference_images():
    payload = _image_payload(refs=["https://img.example/a.png", "https://img.example/b.png"])
    assert set(payload.keys()) == {"model", "prompt", "size", "response_format", "watermark", "image"}
    assert payload["model"] == IMAGE_MODEL
    assert payload["response_format"] == "url"
    assert payload["image"] == ["https://img.example/a.png", "https://img.example/b.png"]


def test_image_size_ratio_ids_are_resolved_to_pixels():
    # Seedream rejects aspect-ratio ids, so the provider translates them instead
    # of forwarding an unsupported value upstream.
    assert _image_payload(size="1:1")["size"] == "2048x2048"
    assert _image_payload(size="9:16")["size"] == "1584x2816"
    assert _image_payload(size="16:9")["size"] == "2816x1584"
    # explicit pixel values and size presets pass through unchanged
    assert _image_payload(size="1273x265")["size"] == "1273x265"
    assert _image_payload(size="2K")["size"] == "2K"
    with pytest.raises(ValueError):
        _image_payload(size="bogus")


def test_image_request_http_shape(rec):
    rec.RESPONSE_JSON = {"data": [{"url": "https://ark.example/out.png"}]}
    p = _provider()
    res = _run(p.generate_image(ImageGenRequest(prompt="x", model="", size="2K")))
    call = _post(rec.CALLS)
    assert call["url"] == f"{BASE}/images/generations"
    assert call["headers"]["Authorization"] == "Bearer test-key"
    assert call["headers"]["Content-Type"] == "application/json"
    assert call["json"]["watermark"] is False
    assert res.urls == ["https://ark.example/out.png"]


# ------------------------------------------------------------ video modes
def test_video_first_frame_role(rec):
    payload = _provider()._video_payload(VideoGenRequest(
        prompt="跑", model="", size="1280x720", mode="first_frame",
        duration_seconds=5, first_frame_url="https://img.example/f.png", watermark=True))
    assert payload["model"] == VIDEO_MODEL
    assert payload["duration"] == 5
    assert payload["watermark"] is True
    types_ = [c["type"] for c in payload["content"]]
    assert types_ == ["text", "image_url"]
    assert payload["content"][1]["role"] == "first_frame"
    assert payload["content"][1]["image_url"]["url"] == "https://img.example/f.png"
    assert payload["ratio"] == "16:9" and payload["resolution"] == "720p"


def test_video_first_last_roles(rec):
    payload = _provider()._video_payload(VideoGenRequest(
        prompt="", model="", size="1:1", mode="first_last",
        duration_seconds=None, first_frame_url="https://img.example/f.png",
        last_frame_url="https://img.example/l.png"))
    roles = [c.get("role") for c in payload["content"] if c["type"] == "image_url"]
    assert roles == ["first_frame", "last_frame"]
    assert payload["duration"] == 4  # None -> model minimum


def test_video_reference_images_roles(rec):
    payload = _provider()._video_payload(VideoGenRequest(
        prompt="参考", model="", size="9:16", mode="reference_images",
        duration_seconds=8,
        reference_image_urls=["https://img.example/1.png", "https://img.example/2.png"]))
    image_items = [c for c in payload["content"] if c["type"] == "image_url"]
    assert len(image_items) == 2
    assert all(item["role"] == "reference_image" for item in image_items)
    assert payload["ratio"] == "9:16"
    assert "resolution" not in payload  # unknown -> omitted, model default


def test_video_submit_http_shape(rec):
    rec.RESPONSE_JSON = {"id": "cgt-123", "status": "queued"}
    p = _provider()
    submit = _run(p.submit_video(VideoGenRequest(
        prompt="跑", model="", size="1280x720", mode="first_frame",
        duration_seconds=5, first_frame_url="https://img.example/f.png")))
    call = _post(rec.CALLS)
    assert call["url"] == f"{BASE}/contents/generations/tasks"
    assert call["headers"]["Authorization"] == "Bearer test-key"
    assert call["json"]["watermark"] is False
    assert call["json"]["duration"] == 5
    assert submit.external_id == "cgt-123"
    assert submit.raw_status == "queued"


def test_video_mode_missing_asset_raises():
    with pytest.raises(ValueError):
        _provider()._video_payload(VideoGenRequest(
            prompt="x", model="", size="1:1", mode="first_frame"))
    with pytest.raises(ValueError):
        _provider()._video_payload(VideoGenRequest(
            prompt="x", model="", size="1:1", mode="reference_images"))


def test_video_bad_mode_raises():
    with pytest.raises(ValueError):
        _provider()._video_payload(VideoGenRequest(
            prompt="x", model="", size="1:1", mode="bogus"))


# -------------------------------------------------------------- poll mapping
def test_get_video_completed(rec):
    rec.RESPONSE_JSON = {"status": "succeeded", "content": {"video_url": "https://ark.example/v.mp4"}}
    p = _provider()
    poll = _run(p.get_video("cgt-123"))
    call = [c for c in rec.CALLS if c["method"] == "GET"][0]
    assert call["url"] == f"{BASE}/contents/generations/tasks/cgt-123"
    assert poll.status == "completed"
    assert poll.video_url == "https://ark.example/v.mp4"


def test_get_video_running_and_failed(rec):
    rec.RESPONSE_JSON = {"status": "running"}
    poll = _run(_provider().get_video("x"))
    assert poll.status == "processing"

    rec.RESPONSE_JSON = {"status": "failed", "error": {"code": "x", "message": "boom"}}
    poll = _run(_provider().get_video("y"))
    assert poll.status == "failed"
    assert poll.error == "boom"


# ------------------------------------------------------------------- registry
def test_registry_resolves_known_channels():
    from app.services.providers.registry import get_provider
    from app.config import settings
    from app.services.providers.ark import ArkProvider as _Ark
    from app.services.providers.rabbit import RabbitProvider as _Rabbit

    settings.GENERATION_DEFAULT_CHANNEL = "rabbit"
    assert get_provider("ark").channel == "ark"
    assert isinstance(get_provider("ark"), _Ark)
    assert isinstance(get_provider("rabbit"), _Rabbit)
    assert get_provider(None).channel == "rabbit"  # settings default


def test_registry_unknown_channel_raises_400():
    from app.services.providers.registry import get_provider
    with pytest.raises(AppException) as exc:
        get_provider("nope")
    assert exc.value.status_code == 400
