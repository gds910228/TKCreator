#!/usr/bin/env python3
"""Real integration smoke test for Supabase Storage object persistence.

Usage (secrets must be exported first, values are never printed):

    cd <repo-root> && set -a && . ./.env.local && set +a
    python3 TKCreator-api/scripts/storage_smoke.py

The script uploads a tiny PNG and a tiny text object, prints the returned
long-lived URL (redacted), then reads both objects back over plain HTTP and
asserts a 200 response with the exact byte length.
"""

from __future__ import annotations

import importlib.util
import os
import pathlib
import re
import sys
import uuid

API_ROOT = pathlib.Path(__file__).resolve().parents[1]
REPO_ROOT = API_ROOT.parent


def load_env_file(path: pathlib.Path) -> None:
    """Minimal .env loader; only fills missing keys, never prints values."""
    if not path.exists():
        return
    for raw in path.read_text().splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


def load_object_storage():
    module_path = API_ROOT / "app" / "services" / "object_storage.py"
    spec = importlib.util.spec_from_file_location("tkcreator_object_storage_smoke", module_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def redact(url: str) -> str:
    """Mask signed-URL tokens / api keys if any leaked into a URL."""
    return re.sub(r"(token|apikey|key)=[^&]+", r"\1=<redacted>", url, flags=re.IGNORECASE)


def main() -> int:
    load_env_file(REPO_ROOT / ".env.local")
    load_env_file(API_ROOT / ".env")

    module = load_object_storage()
    svc = module.object_storage

    bucket = os.environ.get("SUPABASE_STORAGE_BUCKET") or module.DEFAULT_BUCKET
    user_id = "smoke-user"
    task_id = uuid.uuid4().hex

    # 1x1 transparent PNG.
    png_bytes = bytes.fromhex(
        "89504e470d0a1a0a0000000d4948445200000001000000010806000000"
        "1f15c4890000000d49444154789c6360000002000100ffff0300000600"
        "05570c1f0000000049454e44ae426082"
    )
    text_bytes = b"tkcreator storage smoke payload\n"

    print(f"bucket (public)      : {bucket}")
    svc.ensure_bucket(bucket, public=True)
    print(f"bucket ensured       : yes")

    results = []
    for filename, payload, content_type in (
        ("pixel.png", png_bytes, "image/png"),
        ("note.txt", text_bytes, "text/plain"),
    ):
        object_path = module.build_object_path(filename, user_id=user_id, task_id=task_id)
        url = svc.upload_bytes(payload, object_path, content_type, bucket=bucket)
        print(f"uploaded path        : {object_path}")
        print(f"uploaded url         : {redact(url)}")

        exists = svc.exists(object_path, bucket=bucket)
        downloaded = svc.download(object_path, bucket=bucket)
        print(f"client exists        : {exists}")
        print(f"client download bytes: {len(downloaded)} (expected {len(payload)})")

        import httpx

        resp = httpx.get(url, timeout=30.0, follow_redirects=True)
        print(f"HTTP GET status      : {resp.status_code}")
        print(f"HTTP GET body bytes  : {len(resp.content)} (expected {len(payload)})")

        ok = (
            resp.status_code == 200
            and len(resp.content) == len(payload)
            and resp.content == payload
            and exists
            and len(downloaded) == len(payload)
        )
        results.append((object_path, ok))
        print(f"verified             : {'OK' if ok else 'FAILED'}")
        print("-" * 60)

    if not all(ok for _, ok in results):
        print("SMOKE RESULT: FAILED")
        return 1
    print("SMOKE RESULT: PASSED (all objects uploaded and read back byte-identical)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
