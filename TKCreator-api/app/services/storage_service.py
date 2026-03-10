import os
import aiofiles
from fastapi import UploadFile
from typing import Optional
from pathlib import Path
import uuid
import logging

logger = logging.getLogger(__name__)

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

storage_service = StorageService()
