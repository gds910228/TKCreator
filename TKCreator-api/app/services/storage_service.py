import os
import aiofiles
from fastapi import UploadFile
from typing import Optional
from pathlib import Path
import uuid
import logging

logger = logging.getLogger(__name__)


def _load_object_storage():
    """Import the object storage module.

    Preferred path is the normal package import. A file-path fallback keeps the
    module usable when the local ``app`` package is shadowed by an unrelated
    installed ``app`` package (seen in this sandbox).
    """
    try:
        from app.services import object_storage as module

        return module
    except Exception:
        import importlib.util
        from pathlib import Path

        module_path = Path(__file__).with_name("object_storage.py")
        spec = importlib.util.spec_from_file_location("tkcreator_object_storage", module_path)
        if spec is None or spec.loader is None:  # pragma: no cover
            raise ImportError(f"cannot load object storage module at {module_path}")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module


class StorageService:
    def __init__(self, base_dir: str = "public/uploads"):
        self.base_dir = Path(base_dir)
        self.base_dir.mkdir(parents=True, exist_ok=True)
        # Assuming the app mounts 'public/uploads' directory to '/uploads' path
        self.public_url_prefix = "/uploads"

    async def save_file(self, file_content: bytes, filename: str, content_type: Optional[str] = None) -> str:
        """
        Save bytes content to local storage
        Returns the relative URL path
        """
        try:
            # Generate unique filename to avoid conflicts
            ext = os.path.splitext(filename)[1]
            unique_filename = f"{uuid.uuid4()}{ext}"
            file_path = self.base_dir / unique_filename

            async with aiofiles.open(file_path, 'wb') as f:
                await f.write(file_content)

            return f"{self.public_url_prefix}/{unique_filename}"
        except Exception as e:
            logger.error(f"Error saving file locally: {str(e)}")
            raise

    async def save_upload_file(self, file: UploadFile) -> str:
        """
        Save UploadFile to local storage
        """
        try:
            ext = os.path.splitext(file.filename)[1]
            unique_name = f"{uuid.uuid4()}{ext}"
            file_path = self.base_dir / unique_name
            
            async with aiofiles.open(file_path, 'wb') as f:
                content = await file.read()
                await f.write(content)
            
            return f"{self.public_url_prefix}/{unique_name}"
        except Exception as e:
            logger.error(f"Error saving upload file: {str(e)}")
            raise

    async def save_file_persistent(
        self,
        content: bytes,
        filename: str,
        content_type: Optional[str] = None,
        user_id: Optional[str] = None,
        task_id: Optional[str] = None,
    ) -> dict:
        """Persist bytes to object storage first, degrading to local storage.

        Returns ``{"url", "storage", "path", "warning"}``:
        - ``storage == "object"``: ``url`` is a long-lived object storage URL.
        - ``storage == "local"``: object storage was unavailable; ``url`` keeps the
          existing ``/uploads/...`` semantics and ``warning`` explains the fallback.

        This method never raises when the local fallback succeeds, so a task does
        not fail only because the object storage is down.
        """
        try:
            module = _load_object_storage()
            object_path = module.build_object_path(
                filename,
                user_id=user_id,
                task_id=task_id,
                prefix=os.environ.get("SUPABASE_STORAGE_PREFIX") or None,
            )
            url = module.object_storage.upload_bytes(content, object_path, content_type)
            return {"url": url, "storage": "object", "path": object_path, "warning": None}
        except Exception as exc:
            warning = (
                "object storage unavailable, fell back to local storage: "
                f"{type(exc).__name__}: {exc}"
            )
            logger.warning(warning)
            local_path = await self.save_file(content, filename, content_type)
            return {
                "url": local_path,
                "storage": "local",
                "path": local_path,
                "warning": warning,
            }


storage_service = StorageService()
