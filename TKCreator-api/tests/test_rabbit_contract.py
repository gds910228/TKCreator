"""
Rabbit (api.tu-zi.com) contract regression tests.

Goal: prove that RabbitProvider issues EXACTLY the same HTTP requests as the
pre-refactor code did (URL / method / headers / form field set), offline, by
intercepting httpx. No network access is performed.

If this file fails, the rabbit compatibility red line (docs/ADAPTER_CONTRACT.md §3)
has been broken.
"""

from __future__ import annotations

import asyncio
import os
import sys
import types
from pathlib import Path

import pytest

_API_ROOT = Path(__file__).resolve().parents[1]  # .../TKCreator-api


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

# Dev-safe placeholders so app.config Settings can validate without real secrets.
os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "dev-anon")
os.environ.setdefault("SUPABASE_SERVICE_KEY", "dev-service")
os.environ.setdefault("SUPABASE_DB_URL", "postgresql://dev/dev")
os.environ.setdefault("JWT_SECRET", "dev-secret")

import httpx  # noqa: E402

from app.services.providers.base import ImageGenRequest, VideoGenRequest  # noqa: E402
from app.services.providers.rabbit import RabbitProvider  # noqa: E402


# --------------------------------------------------------------------- fakes
class FakeResponse:
    def __init__(self, json_data=None, status_code=200, text="", content=b"binary-bytes"):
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
    """Drop-in httpx.AsyncClient replacement that records every request."""

    CALLS: list = []
    RESPONSE_JSON: dict = {"data": [{"url": "https://rabbit.example/a.png"}],
                           "id": "task-abc", "status": "completed"}

    def __init__(self, *args, **kwargs):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return False

    def _record(self, method, url, headers, content, json_body):
        self.CALLS.append({
            "method": method,
            "url": str(url),
            "headers": dict(headers or {}),
            "content": content,
            "json": json_body,
        })
        return FakeResponse(json_data=self.RESPONSE_JSON)

    async def post(self, url, headers=None, content=None, json=None, **kwargs):
        return self._record("POST", url, headers, content, json)

    async def get(self, url, headers=None, **kwargs):
        return self._record("GET", url, headers, None, None)


@pytest.fixture
def rec(monkeypatch):
    RecordingAsyncClient.CALLS = []
    RecordingAsyncClient.RESPONSE_JSON = {"data": [{"url": "https://rabbit.example/a.png"}],
                                          "id": "task-abc", "status": "completed"}
    monkeypatch.setattr(httpx, "AsyncClient", RecordingAsyncClient)
    return RecordingAsyncClient


def _run(coro):
    return asyncio.run(coro)


def _multipart_field_names(content: bytes, content_type: str) -> list:
    boundary = content_type.split("boundary=")[1]
    lines = content.split(b"--" + boundary.encode())
    names = []
    for chunk in lines:
        for line in chunk.split(b"\r\n"):
            if line.startswith(b"Content-Disposition:") and b"name=" in line:
                raw = line.split(b"name=", 1)[1]
                names.append(raw.split(b";")[0].strip().decode())
    return names


def _post_call(calls):
    return [c for c in calls if c["method"] == "POST"][0]


# --------------------------------------------------------------------- tests
def test_rabbit_singleton_is_module_service():
    from app.services.ai_generation_service import ai_service
    assert RabbitProvider()._service is ai_service
    assert RabbitProvider.channel == "rabbit"


def test_nano_banana_image_payload_unchanged(rec):
    """Nano Banana: POST /v1/images/generations, exact JSON keys, no watermark."""
    p = RabbitProvider()
    _run(p.generate_image(ImageGenRequest(prompt="a cat", model="nano-banana", size="1:1",
                                          watermark=True)))
    call = _post_call(rec.CALLS)
    assert call["method"] == "POST"
    assert call["url"] == "https://api.tu-zi.com/v1/images/generations"
    assert call["headers"]["Content-Type"] == "application/json"
    assert "Authorization" in call["headers"]
    assert set(call["json"].keys()) == {"model", "prompt", "size", "response_format"}
    assert call["json"]["response_format"] == "url"
    # Red line: never leak a new field (watermark) to rabbit.
    assert "watermark" not in call["json"]
    assert "quality" not in call["json"]


def test_nano_banana_quality_flag_for_highres(rec):
    p = RabbitProvider()
    _run(p.generate_image(ImageGenRequest(prompt="x", model="nano-banana-pro-4k", size="2:3")))
    call = _post_call(rec.CALLS)
    assert call["json"]["quality"] == "4k"
    assert set(call["json"].keys()) == {"model", "prompt", "size", "response_format", "quality"}


def test_nano_banana_reference_images_cleaned(rec):
    """dataURL prefixes are stripped exactly as before; URLs kept verbatim."""
    p = RabbitProvider()
    _run(p.generate_image(ImageGenRequest(
        prompt="x", model="nano-banana", size="1:1",
        reference_images=["data:image/png;base64,AAAA", "https://img.example/b.png"],
    )))
    call = _post_call(rec.CALLS)
    assert call["json"]["image"] == ["AAAA", "https://img.example/b.png"]
    assert set(call["json"].keys()) == {"model", "prompt", "size", "response_format", "image"}


def test_flux_image_endpoint_and_payload_unchanged(rec):
    """Flux: POST /flux/v1/{model}, Flux-native header, size map applied."""
    p = RabbitProvider()
    _run(p.generate_image(ImageGenRequest(prompt="x", model="flux-kontext-pro", size="16:9",
                                          reference_images=["https://img.example/a.png"])))
    call = _post_call(rec.CALLS)
    assert call["url"] == "https://api.tu-zi.com/flux/v1/flux-kontext-pro"
    assert set(call["json"].keys()) == {
        "prompt", "width", "height", "steps", "prompt_upsampling", "seed",
        "safety_tolerance", "interval", "output_format", "input_image",
    }
    assert call["json"]["width"] == 1344 and call["json"]["height"] == 768
    assert "watermark" not in call["json"]


def test_flux_size_map(rec):
    expected = {
        "1:1": (1024, 1024), "16:9": (1344, 768), "9:16": (768, 1344),
        "4:3": (1152, 896), "3:4": (896, 1152), "2:3": (768, 1152), "3:2": (1152, 768),
    }
    p = RabbitProvider()
    for size, (w, h) in expected.items():
        rec.CALLS = []
        _run(p.generate_image(ImageGenRequest(prompt="x", model="flux-kontext-max", size=size)))
        call = _post_call(rec.CALLS)
        assert (call["json"]["width"], call["json"]["height"]) == (w, h)


def test_rabbit_video_multipart_fields_unchanged_sora2(rec):
    """sora-2: hand-encoded multipart, fields model/prompt/size/seconds/input_reference."""
    p = RabbitProvider()
    _run(p.submit_video(VideoGenRequest(
        prompt="run", model="sora-2", size="1280x720", mode="first_frame",
        duration_seconds=10, first_frame_url="https://img.example/f.png", watermark=True,
    )))
    call = _post_call(rec.CALLS)
    assert call["url"] == "https://api.tu-zi.com/v1/videos"
    ctype = call["headers"]["Content-Type"]
    assert ctype.startswith("multipart/form-data; boundary=")
    names = _multipart_field_names(call["content"], ctype)
    assert set(names) == {"model", "prompt", "size", "seconds", "input_reference"}
    assert "watermark" not in names  # red line


def test_rabbit_video_fixed_duration_model_omits_seconds(rec):
    """sora-2-4s: no 'seconds' field (pre-refactor branch preserved)."""
    p = RabbitProvider()
    _run(p.submit_video(VideoGenRequest(
        prompt="run", model="sora-2-4s", size="1280x720", mode="first_frame",
        first_frame_url="https://img.example/f.png",
    )))
    call = _post_call(rec.CALLS)
    names = _multipart_field_names(call["content"], call["headers"]["Content-Type"])
    assert set(names) == {"model", "prompt", "size", "input_reference"}


def test_rabbit_video_no_reference_omits_input_reference(rec):
    p = RabbitProvider()
    _run(p.submit_video(VideoGenRequest(
        prompt="run", model="sora-2", size="1280x720", mode="first_frame", duration_seconds=10,
    )))
    call = _post_call(rec.CALLS)
    names = _multipart_field_names(call["content"], call["headers"]["Content-Type"])
    assert set(names) == {"model", "prompt", "size", "seconds"}


def test_rabbit_get_task_status_endpoint(rec):
    p = RabbitProvider()
    _run(p.get_video("ext-123"))
    call = [c for c in rec.CALLS if c["method"] == "GET"][0]
    assert call["url"] == "https://api.tu-zi.com/v1/videos/ext-123"
    assert "Authorization" in call["headers"]
    assert "Content-Type" not in call["headers"]


def test_rabbit_download_uses_download_file(rec):
    rec.RESPONSE_JSON = {}
    p = RabbitProvider()
    data = _run(p.download("https://cdn.example/v.mp4"))
    assert isinstance(data, bytes)
