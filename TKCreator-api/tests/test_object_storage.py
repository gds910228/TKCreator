"""Unit tests for object storage + persistent storage fallback.

The supabase client is fully mocked; no network calls are made.

Note: the local ``app`` package is loaded by file path because an unrelated
installed ``app`` package can shadow it in some environments (this sandbox).
"""

from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys
import types

import pytest

API_ROOT = pathlib.Path(__file__).resolve().parents[1]
OBJECT_STORAGE_PATH = API_ROOT / "app" / "services" / "object_storage.py"
STORAGE_SERVICE_PATH = API_ROOT / "app" / "services" / "storage_service.py"


def _load_module(name: str, path: pathlib.Path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


os_mod = _load_module("tkcreator_object_storage", OBJECT_STORAGE_PATH)
ss_mod = _load_module("tkcreator_storage_service", STORAGE_SERVICE_PATH)


# --------------------------------------------------------------------------- #
# Fake Supabase client
# --------------------------------------------------------------------------- #
class _FakeBucket:
    def __init__(self, name: str, public: bool):
        self.name = name
        self.public = public


class _FakeBucketProxy:
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.objects: dict[str, bytes] = {}
        self.calls: dict[str, object] = {}

    def upload(self, path, file, file_options=None):
        self.calls["upload"] = (path, file, file_options)
        self.objects[path] = file
        return {"path": path}

    def get_public_url(self, path, options=None):
        self.calls["get_public_url"] = (path, options)
        return f"{self.base_url}/object/public/{path}"

    def create_signed_url(self, path, expires_in, options=None):
        self.calls["create_signed_url"] = (path, expires_in)
        return {
            "signedURL": f"{self.base_url}/object/sign/{path}?token=tok&expires={expires_in}"
        }

    def exists(self, path):
        return path in self.objects

    def remove(self, paths):
        removed = [p for p in paths if self.objects.pop(p, None) is not None]
        return [{"name": p} for p in paths]

    def download(self, path):
        if path not in self.objects:
            raise RuntimeError("Object not found")
        return self.objects[path]


class _FakeStorage:
    def __init__(self, buckets=None):
        self.buckets = list(buckets or [])
        self.proxies: dict[str, _FakeBucketProxy] = {}
        self.created: list[tuple] = []

    def list_buckets(self):
        return list(self.buckets)

    def create_bucket(self, id, name=None, options=None):
        self.created.append((id, options))
        self.buckets.append(_FakeBucket(id, bool((options or {}).get("public"))))
        return {"name": id}

    def from_(self, name):
        return self.proxies.setdefault(name, _FakeBucketProxy(f"https://fake/{name}"));


class _FakeClient:
    def __init__(self, buckets=None):
        self.storage = _FakeStorage(buckets)


def make_service(public=True, existing=None):
    buckets = [_FakeBucket("tkcreator-generated", public)] if existing is None else existing
    client = _FakeClient(buckets)
    service = os_mod.ObjectStorageService(client=client, bucket="tkcreator-generated")
    return service


# --------------------------------------------------------------------------- #
# ensure_bucket
# --------------------------------------------------------------------------- #
def test_ensure_bucket_idempotent_when_exists():
    service = make_service(public=True, existing=[_FakeBucket("tkcreator-generated", True)])
    service.ensure_bucket("tkcreator-generated", public=True)
    assert service.client.storage.created == []  # no create call


def test_ensure_bucket_creates_when_missing():
    service = make_service(public=True, existing=[])
    service.ensure_bucket("tkcreator-generated", public=True)
    assert service.client.storage.created == [("tkcreator-generated", {"public": True})]


def test_ensure_bucket_tolerates_race():
    service = make_service(public=True, existing=[])

    def racing_create(id, name=None, options=None):
        service.client.storage.create_bucket = _original_create
        raise RuntimeError("Duplicate bucket")

    _original_create = service.client.storage.create_bucket
    service.client.storage.create_bucket = racing_create
    service.client.storage.buckets.append(_FakeBucket("tkcreator-generated", True))
    service.ensure_bucket("tkcreator-generated", public=True)  # should not raise


# --------------------------------------------------------------------------- #
# URL generation
# --------------------------------------------------------------------------- #
def test_public_url_generation():
    service = make_service(public=True)
    url = service.upload_bytes(b"hello", "u/t/a.png", "image/png")
    assert url == "https://fake/tkcreator-generated/object/public/u/t/a.png"
    proxy = service.client.storage.proxies["tkcreator-generated"]
    assert proxy.calls["get_public_url"][0] == "u/t/a.png"
    assert "create_signed_url" not in proxy.calls


def test_private_signed_url_is_long_lived():
    service = make_service(public=False)
    url = service.upload_bytes(b"hello", "u/t/a.bin", None)
    proxy = service.client.storage.proxies["tkcreator-generated"]
    path, expires_in = proxy.calls["create_signed_url"]
    assert path == "u/t/a.bin"
    assert expires_in >= os_mod.MIN_SIGNED_URL_EXPIRES_SECONDS
    assert "token=tok" in url


def test_private_signed_url_rejects_short_expiry():
    service = make_service(public=False)
    with pytest.raises(os_mod.ObjectStorageError):
        service.get_long_lived_url("u/t/a.bin", expires_in=60)


# --------------------------------------------------------------------------- #
# Exceptions
# --------------------------------------------------------------------------- #
def test_upload_failure_raises_clear_error():
    service = make_service(public=True)

    def boom(path, file, file_options=None):
        raise RuntimeError("network down")

    service.client.storage.from_("tkcreator-generated").upload = boom
    with pytest.raises(os_mod.ObjectStorageError) as exc:
        service.upload_bytes(b"x", "u/t/a.png", "image/png")
    assert "failed to upload" in str(exc.value)


def test_signed_url_failure_raises_clear_error():
    service = make_service(public=False)
    proxy = service.client.storage.from_("tkcreator-generated")
    proxy.objects["u/t/a.bin"] = b"x"

    def boom(path, expires_in, options=None):
        raise RuntimeError("signing failed")

    proxy.create_signed_url = boom
    with pytest.raises(os_mod.ObjectStorageError) as exc:
        service.get_long_lived_url("u/t/a.bin")
    assert "failed to create signed URL" in str(exc.value)


def test_exists_and_delete_failure_raise():
    service = make_service(public=True)
    proxy = service.client.storage.from_("tkcreator-generated")

    def boom(path):
        raise RuntimeError("boom")

    proxy.exists = boom
    with pytest.raises(os_mod.ObjectStorageError):
        service.exists("u/t/a.png")

    proxy.remove = boom
    with pytest.raises(os_mod.ObjectStorageError):
        service.delete("u/t/a.png")


# --------------------------------------------------------------------------- #
# Path traversal rejection
# --------------------------------------------------------------------------- #
@pytest.mark.parametrize(
    "bad_path",
    ["../secret", "a/../b", "/abs/path", "a//b", "a/./b", "..", "", "a/b/", "a\\b"],
)
def test_validate_object_path_rejects_illegal_paths(bad_path):
    with pytest.raises(os_mod.ObjectStorageError):
        os_mod.validate_object_path(bad_path)


def test_upload_rejects_traversal():
    service = make_service(public=True)
    with pytest.raises(os_mod.ObjectStorageError):
        service.upload_bytes(b"x", "../escape.txt", None)
    assert service.client.storage.from_("tkcreator-generated").calls.get("upload") is None


def test_delete_confined_to_prefix():
    service = make_service(public=True)
    proxy = service.client.storage.from_("tkcreator-generated")
    proxy.objects["user1/task1/a.png"] = b"x"
    assert service.delete("user1/task1/a.png", prefix="user1") is True
    # outside prefix -> rejected, object untouched
    proxy.objects["user2/task2/b.png"] = b"y"
    with pytest.raises(os_mod.ObjectStorageError):
        service.delete("user2/task2/b.png", prefix="user1")
    assert "user2/task2/b.png" in proxy.objects


def test_build_object_path_layout_and_defaults():
    path = os_mod.build_object_path("a.png", user_id="u1", task_id="t1")
    assert path == "u1/t1/a.png"
    with pytest.raises(os_mod.ObjectStorageError):
        os_mod.build_object_path("a.png", user_id="../evil", task_id="t1")


# --------------------------------------------------------------------------- #
# storage_service.save_file_persistent
# --------------------------------------------------------------------------- #
class _StubObjectStorage:
    def __init__(self, result=None, error=None):
        self.result = result
        self.error = error

    def upload_bytes(self, data, path, content_type=None, bucket=None):
        if self.error:
            raise self.error
        return self.result


def _stub_module(result=None, error=None):
    module = types.SimpleNamespace()

    def build_object_path(filename, user_id=None, task_id=None, prefix=None):
        return f"{user_id or 'anonymous'}/{task_id or 'tid'}/{filename}"

    module.build_object_path = build_object_path
    module.object_storage = _StubObjectStorage(result=result, error=error)
    return module


def test_save_file_persistent_uses_object_storage(tmp_path, monkeypatch):
    service = ss_mod.StorageService(base_dir=str(tmp_path))
    monkeypatch.setattr(
        ss_mod,
        "_load_object_storage",
        lambda: _stub_module(result="https://cdn.example.com/gen/a.png"),
    )
    out = asyncio.run(
        service.save_file_persistent(b"pngbytes", "a.png", "image/png", user_id="u1", task_id="t1")
    )
    assert out["storage"] == "object"
    assert out["url"] == "https://cdn.example.com/gen/a.png"
    assert out["path"] == "u1/t1/a.png"
    assert out["warning"] is None


def test_save_file_persistent_falls_back_to_local(tmp_path, monkeypatch):
    service = ss_mod.StorageService(base_dir=str(tmp_path))
    monkeypatch.setattr(
        ss_mod,
        "_load_object_storage",
        lambda: _stub_module(error=os_mod.ObjectStorageError("bucket unavailable")),
    )
    out = asyncio.run(
        service.save_file_persistent(b"pngbytes", "a.png", "image/png", user_id="u1", task_id="t1")
    )
    assert out["storage"] == "local"
    assert out["url"].startswith("/uploads/")
    assert out["warning"] and "object storage unavailable" in out["warning"]
    saved = tmp_path / out["url"].split("/")[-1]
    assert saved.read_bytes() == b"pngbytes"


def test_legacy_local_api_unchanged(tmp_path):
    service = ss_mod.StorageService(base_dir=str(tmp_path))
    rel = asyncio.run(service.save_file(b"legacy", "x.png", "image/png"))
    assert rel.startswith("/uploads/")
    assert (tmp_path / rel.split("/")[-1]).read_bytes() == b"legacy"
