"""
Object storage service backed by Supabase Storage (supabase-py 2.x).

Goal: persist generated assets in a platform-managed bucket and hand out a
long-lived, directly accessible URL, so third-party temporary links are not the
delivery URL anymore.

Design notes:
- No hard dependency on ``app.config`` at import time: credentials are resolved
  lazily from environment variables first, then from ``app.config.settings``.
  This keeps the module importable in isolation (tests / smoke scripts).
- Every external call failure raises :class:`ObjectStorageError` (never silent).
- Object paths follow ``{user_id}/{task_id}/{filename}`` and ``..`` traversal is
  rejected.
"""

from __future__ import annotations

import logging
import os
import re
import uuid
from typing import Any, Optional

logger = logging.getLogger(__name__)

# Default bucket created for this project (see artifacts/rd_storage_report.md).
DEFAULT_BUCKET = "tkcreator-generated"

# Signed URL lifetime: Supabase Storage accepts long expirations. Keep >= 7 days
# as required, default to ~10 years for "persistently accessible" semantics.
MIN_SIGNED_URL_EXPIRES_SECONDS = 7 * 24 * 60 * 60
DEFAULT_SIGNED_URL_EXPIRES_SECONDS = 10 * 365 * 24 * 60 * 60

# Characters that must never appear in an object path we generate.
_UNSAFE_SEGMENT = re.compile(r"[\x00-\x1f]")


class ObjectStorageError(Exception):
    """Raised when an object storage operation fails or input is rejected."""


def resolve_credentials() -> tuple[Optional[str], Optional[str]]:
    """Return ``(supabase_url, service_key)`` without printing any secret.

    Environment variables win; falls back to ``app.config.settings`` when the
    environment is incomplete (e.g. running under the FastAPI app).
    """
    url = os.environ.get("SUPABASE_URL")
    key = (
        os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        or os.environ.get("SUPABASE_SERVICE_KEY")
    )
    if not url or not key:
        try:  # pragma: no cover - exercised in-app, hard to isolate in tests
            from app.config import settings  # type: ignore

            url = url or getattr(settings, "SUPABASE_URL", None)
            key = key or (
                getattr(settings, "SUPABASE_SERVICE_KEY", None)
                or getattr(settings, "SUPABASE_SERVICE_ROLE_KEY", None)
            )
        except Exception:  # pragma: no cover
            pass
    return url, key


def default_bucket() -> str:
    return os.environ.get("SUPABASE_STORAGE_BUCKET") or DEFAULT_BUCKET


def validate_object_path(path: str) -> str:
    """Validate and normalize an object path.

    Rules: no empty path, no backslashes, no absolute path, no empty/``.``/``..``
    segment, no control characters, no trailing slash.
    """
    if not isinstance(path, str) or not path.strip():
        raise ObjectStorageError("object path must be a non-empty string")
    if "\\" in path:
        raise ObjectStorageError(f"object path must not contain backslashes: {path!r}")
    if path.startswith("/"):
        raise ObjectStorageError(f"object path must be relative: {path!r}")
    if path.endswith("/"):
        raise ObjectStorageError(f"object path must not end with '/': {path!r}")
    for segment in path.split("/"):
        if segment in ("", ".", ".."):
            raise ObjectStorageError(f"object path contains illegal segment {segment!r}: {path!r}")
        if _UNSAFE_SEGMENT.search(segment):
            raise ObjectStorageError(f"object path contains control characters: {path!r}")
    return path


def build_object_path(
    filename: str,
    user_id: Optional[str] = None,
    task_id: Optional[str] = None,
    prefix: Optional[str] = None,
) -> str:
    """Build ``{prefix}/{user_id}/{task_id}/{filename}`` with safe defaults."""
    safe_name = os.path.basename(filename or "").strip()
    if not safe_name or safe_name in (".", ".."):
        safe_name = f"{uuid.uuid4().hex}.bin"
    segments = []
    if prefix:
        segments.extend(p.strip("/") for p in prefix.split("/") if p.strip("/"))
    segments.append(user_id or "anonymous")
    segments.append(task_id or uuid.uuid4().hex)
    segments.append(safe_name)
    return validate_object_path("/".join(segments))


def _ensure_within_prefix(path: str, prefix: Optional[str]) -> str:
    """Reject deleting/reading anything outside the caller's prefix."""
    if prefix:
        norm_prefix = prefix.strip("/")
        if not (path == norm_prefix or path.startswith(norm_prefix + "/")):
            raise ObjectStorageError(
                f"path {path!r} is outside the allowed prefix {norm_prefix!r}"
            )
        if path == norm_prefix:
            raise ObjectStorageError("refusing to operate on the prefix root")
    return path


class ObjectStorageService:
    """Thin wrapper around ``supabase.storage`` with explicit error semantics."""

    def __init__(self, client: Any = None, bucket: Optional[str] = None):
        self._client = client
        self._bucket_name = bucket
        self._public_cache: dict[str, bool] = {}

    # -- client plumbing -----------------------------------------------------
    @property
    def bucket(self) -> str:
        return self._bucket_name or default_bucket()

    @property
    def client(self) -> Any:
        if self._client is None:
            url, key = resolve_credentials()
            if not url or not key:
                raise ObjectStorageError(
                    "SUPABASE_URL / service key not configured; object storage unavailable"
                )
            try:
                from supabase import create_client  # type: ignore

                self._client = create_client(url, key)
            except Exception as exc:  # pragma: no cover
                raise ObjectStorageError(f"failed to create Supabase client: {exc}") from exc
        return self._client

    def _bucket_proxy(self, bucket: Optional[str]):
        return self.client.storage.from_(bucket or self.bucket)

    # -- bucket management ---------------------------------------------------
    def ensure_bucket(self, name: Optional[str] = None, public: bool = True) -> None:
        """Create the bucket if missing; idempotent when it already exists."""
        target = name or self.bucket
        try:
            buckets = self.client.storage.list_buckets()
        except Exception as exc:
            raise ObjectStorageError(f"failed to list buckets: {exc}") from exc
        for existing in buckets or []:
            existing_name = getattr(existing, "name", None)
            if existing_name is None and isinstance(existing, dict):
                existing_name = existing.get("name")
            if existing_name == target:
                self._public_cache[target] = bool(
                    getattr(existing, "public", None)
                    if not isinstance(existing, dict)
                    else existing.get("public")
                )
                return
        try:
            self.client.storage.create_bucket(target, options={"public": bool(public)})
        except Exception as exc:
            # Re-check: a concurrent create may have won the race.
            try:
                buckets = self.client.storage.list_buckets()
            except Exception:
                buckets = []
            if any(
                (getattr(b, "name", None) or (b.get("name") if isinstance(b, dict) else None)) == target
                for b in (buckets or [])
            ):
                return
            raise ObjectStorageError(
                f"failed to create bucket {target!r}: {exc}"
            ) from exc
        self._public_cache[target] = bool(public)

    def _is_public(self, bucket: Optional[str]) -> bool:
        target = bucket or self.bucket
        if target in self._public_cache:
            return self._public_cache[target]
        try:
            buckets = self.client.storage.list_buckets()
        except Exception:
            self._public_cache[target] = False
            return False
        for b in buckets or []:
            name = getattr(b, "name", None) or (b.get("name") if isinstance(b, dict) else None)
            if name == target:
                pub = getattr(b, "public", None)
                if pub is None and isinstance(b, dict):
                    pub = b.get("public")
                self._public_cache[target] = bool(pub)
                return self._public_cache[target]
        self._public_cache[target] = False
        return False

    # -- object operations ---------------------------------------------------
    def upload_bytes(
        self,
        data: bytes,
        path: str,
        content_type: Optional[str] = None,
        bucket: Optional[str] = None,
    ) -> str:
        """Upload bytes and return a long-lived accessible URL.

        Public bucket -> ``get_public_url``; private bucket -> signed URL with a
        very long expiration (>= 7 days).
        """
        if not isinstance(data, (bytes, bytearray)):
            raise ObjectStorageError("upload_bytes requires bytes content")
        object_path = validate_object_path(path)
        target = bucket or self.bucket
        try:
            proxy = self._bucket_proxy(target)
            file_options: dict[str, Any] = {
                "content-type": content_type or "application/octet-stream",
                "upsert": "true",
            }
            proxy.upload(object_path, bytes(data), file_options)
        except Exception as exc:
            raise ObjectStorageError(
                f"failed to upload object {object_path!r} to bucket {target!r}: {exc}"
            ) from exc
        return self.get_long_lived_url(object_path, bucket=target)

    def get_long_lived_url(
        self,
        path: str,
        bucket: Optional[str] = None,
        expires_in: int = DEFAULT_SIGNED_URL_EXPIRES_SECONDS,
    ) -> str:
        object_path = validate_object_path(path)
        target = bucket or self.bucket
        if expires_in < MIN_SIGNED_URL_EXPIRES_SECONDS:
            raise ObjectStorageError(
                f"expires_in must be >= {MIN_SIGNED_URL_EXPIRES_SECONDS} seconds"
            )
        proxy = self._bucket_proxy(target)
        if self._is_public(target):
            try:
                url = proxy.get_public_url(object_path)
            except Exception as exc:
                raise ObjectStorageError(
                    f"failed to build public URL for {object_path!r}: {exc}"
                ) from exc
            if isinstance(url, dict):  # defensive: some versions wrap it
                url = url.get("publicURL") or url.get("public_url") or url
            if not url:
                raise ObjectStorageError(f"empty public URL for {object_path!r}")
            return str(url)
        try:
            signed = proxy.create_signed_url(object_path, expires_in)
        except Exception as exc:
            raise ObjectStorageError(
                f"failed to create signed URL for {object_path!r}: {exc}"
            ) from exc
        if isinstance(signed, dict):
            url = (
                signed.get("signedURL")
                or signed.get("signed_url")
                or signed.get("signedUrl")
            )
        else:
            url = getattr(signed, "signed_url", None) or getattr(signed, "signedURL", None)
        if not url:
            raise ObjectStorageError(f"empty signed URL for {object_path!r}: {signed!r}")
        return str(url)

    def exists(self, path: str, bucket: Optional[str] = None) -> bool:
        object_path = validate_object_path(path)
        try:
            return bool(self._bucket_proxy(bucket).exists(object_path))
        except Exception as exc:
            raise ObjectStorageError(
                f"failed to check existence of {object_path!r}: {exc}"
            ) from exc

    def delete(
        self,
        path: str,
        bucket: Optional[str] = None,
        prefix: Optional[str] = None,
    ) -> bool:
        """Delete an object, strictly confined to ``prefix`` when provided."""
        object_path = validate_object_path(path)
        _ensure_within_prefix(object_path, prefix)
        try:
            result = self._bucket_proxy(bucket).remove([object_path])
        except Exception as exc:
            raise ObjectStorageError(
                f"failed to delete object {object_path!r}: {exc}"
            ) from exc
        return bool(result)

    def download(self, path: str, bucket: Optional[str] = None) -> bytes:
        object_path = validate_object_path(path)
        try:
            return self._bucket_proxy(bucket).download(object_path)
        except Exception as exc:
            raise ObjectStorageError(
                f"failed to download object {object_path!r}: {exc}"
            ) from exc


# Module-level singleton for convenient use.
object_storage = ObjectStorageService()


def ensure_bucket(name: str, public: bool = True) -> None:
    object_storage.ensure_bucket(name, public=public)


def upload_bytes(
    data: bytes,
    path: str,
    content_type: Optional[str] = None,
    bucket: Optional[str] = None,
) -> str:
    return object_storage.upload_bytes(data, path, content_type, bucket)
