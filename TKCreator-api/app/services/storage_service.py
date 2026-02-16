"""
Local File Storage Service
Stores generated media files locally and provides access URLs
"""
import os
import aiofiles
from pathlib import Path
from typing import Optional
import uuid
from datetime import datetime

from app.config import settings


class LocalFileStorage:
    """Local file storage service for generated media"""

    def __init__(self):
        # Base directory for uploads
        self.base_dir = Path(__file__).parent.parent.parent / "public" / "uploads"
        self.base_dir.mkdir(parents=True, exist_ok=True)

        # Subdirectories
        self.video_dir = self.base_dir / "videos"
        self.image_dir = self.base_dir / "images"
        self.video_dir.mkdir(parents=True, exist_ok=True)
        self.image_dir.mkdir(parents=True, exist_ok=True)

    def get_base_url(self) -> str:
        """Get base URL for accessing files"""
        # In development, serve files directly from backend
        return f"http://localhost:{settings.PORT}/uploads"

    async def save_file(
        self,
        content: bytes,
        filename: Optional[str] = None,
        file_type: str = "video"
    ) -> str:
        """
        Save file to local storage and return URL

        Args:
            content: File content as bytes
            filename: Optional filename (generated if not provided)
            file_type: 'video' or 'image'

        Returns:
            Public URL to access the file
        """
        # Generate filename if not provided
        if not filename:
            ext = ".mp4" if file_type == "video" else ".png"
            filename = f"{uuid.uuid4()}{ext}"

        # Determine directory based on file type
        target_dir = self.video_dir if file_type == "video" else self.image_dir
        file_path = target_dir / filename

        # Save file
        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(content)

        # Return public URL
        subfolder = "videos" if file_type == "video" else "images"
        return f"{self.get_base_url()}/{subfolder}/{filename}"

    async def download_and_save(
        self,
        url: str,
        filename: Optional[str] = None,
        file_type: str = "video"
    ) -> str:
        """
        Download file from URL and save to local storage

        Args:
            url: URL to download from
            filename: Optional filename for saved file
            file_type: 'video' or 'image'

        Returns:
            Local URL to access the downloaded file
        """
        import httpx

        async with httpx.AsyncClient() as client:
            response = await client.get(url, timeout=30.0)
            response.raise_for_status()
            content = response.content

        return await self.save_file(content, filename, file_type)

    def file_exists(self, relative_path: str) -> bool:
        """Check if a file exists"""
        file_path = self.base_dir / relative_path.lstrip('/')
        return file_path.exists()

    def delete_file(self, relative_path: str) -> bool:
        """Delete a file"""
        try:
            file_path = self.base_dir / relative_path.lstrip('/')
            if file_path.exists():
                file_path.unlink()
                return True
            return False
        except Exception:
            return False


# Singleton instance
_storage_instance: Optional[LocalFileStorage] = None


def get_storage() -> LocalFileStorage:
    """Get storage service instance"""
    global _storage_instance
    if _storage_instance is None:
        _storage_instance = LocalFileStorage()
    return _storage_instance
