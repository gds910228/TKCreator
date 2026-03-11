"""
Download routes for handling file downloads with proper headers
"""
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pathlib import Path
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

# Uploads directory
UPLOADS_DIR = Path(__file__).parent.parent.parent / "public" / "uploads"


@router.get("/images/{filename}")
async def download_image(filename: str):
    """
    Download uploaded image with proper headers

    Sets Content-Disposition to force download instead of opening in browser
    No authentication required - files are publicly accessible after generation
    """
    try:
        # Security check: only allow safe filenames
        if ".." in filename or "/" in filename or "\\" in filename:
            raise HTTPException(status_code=400, detail="Invalid filename")

        # Build file path
        file_path = UPLOADS_DIR / filename

        # Check if file exists
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found")

        # Read file content
        with open(file_path, "rb") as f:
            content = f.read()

        # Determine content type
        if filename.endswith(".png"):
            media_type = "image/png"
        elif filename.endswith(".jpg") or filename.endswith(".jpeg"):
            media_type = "image/jpeg"
        elif filename.endswith(".webp"):
            media_type = "image/webp"
        else:
            media_type = "application/octet-stream"

        # Return response with download headers
        return Response(
            content=content,
            media_type=media_type,
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET",
                "Access-Control-Allow-Headers": "*",
                "Cache-Control": "public, max-age=31536000",  # Cache for 1 year
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error downloading file {filename}: {e}")
        raise HTTPException(status_code=500, detail="Download failed")
