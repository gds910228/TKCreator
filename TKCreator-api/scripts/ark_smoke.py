#!/usr/bin/env python3
"""
Ark (火山方舟) manual smoke script.

IMPORTANT: this is a manual integration helper. The dev Ark account does NOT have
the model service activated yet, so a real call currently returns a "not activated"
error. Do NOT run this expecting a generated asset until Main/owner authorises real
integration. The script only performs read/single-request calls; it never changes
account/endpoint state.

Secrets are never printed: only the request target, the resolved parameters and
the (desensitised) response URL / error are shown.

Usage
-----
    cd <repo root>
    set -a && . ./.env.local && set +a
    python3 TKCreator-api/scripts/ark_smoke.py \
        --channel ark --model doubao-seedance-1-0-pro-fast \
        --mode first_frame --prompt "一只猫在草地上奔跑" \
        --size 1280x720 --duration 5 --watermark false \
        [--first-frame-url https://... ] [--last-frame-url https://... ] \
        [--reference-image-url https://...]

For images use ``--kind image`` (default) with ``--model doubao-seedream-4-5-251128``.
Videos use ``--kind video``.
"""

from __future__ import annotations

import argparse
import asyncio
import os
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]  # .../<repo>
API_ROOT = REPO_ROOT / "TKCreator-api"


def _bootstrap_env() -> None:
    """Make ``app.config.settings`` importable from just ``.env.local``.

    ``.env.local`` provides SUPABASE_SERVICE_ROLE_KEY / POSTGRES_URL while
    ``app.config.Settings`` expects SUPABASE_SERVICE_KEY / SUPABASE_DB_URL / JWT_SECRET.
    We only fill in dev-safe fallbacks when the canonical names are absent; no
    secret values are ever printed.
    """
    os.environ.setdefault("SUPABASE_SERVICE_KEY", os.environ.get("SUPABASE_SERVICE_ROLE_KEY", ""))
    os.environ.setdefault("SUPABASE_DB_URL", os.environ.get("POSTGRES_URL", ""))
    os.environ.setdefault("JWT_SECRET", "dev-smoke-token-not-used")


def _bootstrap_import_path() -> None:
    """Resolve the local ``app`` namespace package even if an unrelated ``app``
    regular package exists in site-packages."""
    import types
    import importlib

    if str(API_ROOT) not in sys.path:
        sys.path.insert(0, str(API_ROOT))
    existing = sys.modules.get("app")
    if existing is not None and getattr(existing, "__file__", None):
        # site-packages shadow -> replace with our local namespace package
        del sys.modules["app"]
        for name in [n for n in list(sys.modules) if n == "app" or n.startswith("app.")]:
            del sys.modules[name]
    if "app" not in sys.modules:
        pkg = types.ModuleType("app")
        pkg.__path__ = [str(API_ROOT / "app")]
        sys.modules["app"] = pkg


def _mask_url(url: str) -> str:
    """Keep the URL (printable per spec) but never leak key material."""
    return url


def parse_args(argv=None):
    p = argparse.ArgumentParser(description="Ark provider smoke test")
    p.add_argument("--channel", default="ark", choices=["ark", "rabbit"])
    p.add_argument("--kind", default="image", choices=["image", "video"])
    p.add_argument("--model", default=None, help="override model id")
    p.add_argument("--prompt", default="一只猫在阳光草地上奔跑，电影感画面")
    p.add_argument("--size", default="1280x720")
    p.add_argument("--mode", default="first_frame",
                   choices=["first_frame", "first_last", "reference_images"])
    p.add_argument("--duration", type=int, default=None)
    p.add_argument("--watermark", default="false", help="true/false (explicit)")
    p.add_argument("--first-frame-url", default=None)
    p.add_argument("--last-frame-url", default=None)
    p.add_argument("--reference-image-url", action="append", default=[])
    p.add_argument("--poll", action="store_true", help="poll the video task once")
    return p.parse_args(argv)


async def run(args) -> int:
    _bootstrap_import_path()
    _bootstrap_env()

    from app.services.providers.registry import get_provider
    from app.services.providers.base import ImageGenRequest, VideoGenRequest

    watermark = None if args.watermark in ("", "none", "None") else args.watermark.lower() == "true"

    try:
        provider = get_provider(args.channel)
    except Exception as exc:
        print(f"[ERROR] cannot resolve provider for channel={args.channel}: {exc}")
        return 2

    if args.kind == "image":
        req = ImageGenRequest(
            prompt=args.prompt,
            model=args.model or getattr(provider, "image_model", "doubao-seedream-4-5-251128"),
            size=args.size,
            reference_images=list(args.reference_image_url),
            watermark=watermark,
        )
        try:
            result = await provider.generate_image(req)
        except Exception as exc:
            print(f"[RESULT] image request failed (expected while model not activated): {exc}")
            return 1
        print("[RESULT] image ok")
        print(f"  urls: {[_mask_url(u) for u in result.urls]}")
        return 0

    # video
    req = VideoGenRequest(
        prompt=args.prompt,
        model=args.model or getattr(provider, "video_model", "doubao-seedance-1-0-pro-fast"),
        size=args.size,
        mode=args.mode,
        duration_seconds=args.duration,
        first_frame_url=args.first_frame_url,
        last_frame_url=args.last_frame_url,
        reference_image_urls=list(args.reference_image_url),
        watermark=watermark,
    )
    try:
        submit = await provider.submit_video(req)
    except Exception as exc:
        print(f"[RESULT] video submit failed (expected while model not activated): {exc}")
        return 1
    print("[RESULT] video submitted")
    print(f"  external_id: {submit.external_id}")
    print(f"  raw_status: {submit.raw_status}")
    if args.poll and submit.external_id:
        try:
            poll = await provider.get_video(submit.external_id)
        except Exception as exc:
            print(f"  poll failed: {exc}")
            return 1
        print(f"  poll status: {poll.status} progress={poll.progress}")
        if poll.video_url:
            print(f"  video_url: {_mask_url(poll.video_url)}")
        if poll.error:
            print(f"  error: {poll.error}")
    return 0


def main(argv=None) -> int:
    return asyncio.run(run(parse_args(argv)))


if __name__ == "__main__":
    raise SystemExit(main())
