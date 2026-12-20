"""
Download routes for handling file downloads with proper headers
"""
import logging
from pathlib import Path
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

# Uploads directory
UPLOADS_DIR = Path(__file__).parent.parent.parent / "public" / "uploads"

# Extra domains allowed for proxy download (security measure). The generation
# results now live in object storage, so the configured storage hosts are added
# dynamically below instead of being hard-coded.
STATIC_ALLOWED_DOMAINS = [
    "apioss15.sydney-ai.com",
    "pro.filesystem.site",
    "filesystem.site",
]


def _host_of(value: str) -> str:
    if not value:
        return ""
    candidate = value if "//" in value else f"https://{value}"
    host = urlparse(candidate).netloc or ""
    return host.split(":")[0].lower()


def allowed_domains() -> set:
    """Static third-party hosts plus this deployment's own storage hosts."""
    domains = set(STATIC_ALLOWED_DOMAINS)
    for candidate in (
        settings.SUPABASE_URL,
        settings.ARK_BASE_URL,
        settings.STORAGE_ENDPOINT,
        settings.TOS_ENDPOINT,
        settings.TOS_BUCKET_ENDPOINT,
    ):
        host = _host_of(candidate or "")
        if host:
            domains.add(host)
    return domains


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


@router.get("/proxy")
async def proxy_download(url: str):
    """
    Proxy download for remote images (e.g., from Rabbit API)

    Downloads the remote image server-side and returns it with proper
    Content-Disposition header to force download instead of opening in browser.

    This avoids CORS issues when downloading from remote URLs.
    """
    try:
        # Security check: validate URL format
        if not url.startswith(("http://", "https://")):
            raise HTTPException(status_code=400, detail="Invalid URL format")

        # Security check: only allow whitelisted domains
        from urllib.parse import urlparse
        parsed_url = urlparse(url)
        domain = parsed_url.netloc

        # Remove port if present
        if ":" in domain:
            domain = domain.split(":")[0]

        if domain.lower() not in allowed_domains():
            logger.warning(f"Blocked proxy download to non-allowed domain: {domain}")
            raise HTTPException(
                status_code=403,
                detail=f"Domain not allowed for proxy download"
            )

        # Extract filename from URL
        filename = "image.png"
        if "/" in url:
            potential_filename = url.split("/")[-1]
            # Remove query parameters
            potential_filename = potential_filename.split("?")[0]
            if potential_filename and len(potential_filename) > 3:
                filename = potential_filename
                if not filename.endswith((".png", ".jpg", ".jpeg", ".webp")):
                    filename += ".png"

        logger.info(f"[PROXY DOWNLOAD] Fetching: {url}")

        # Download the image server-side
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url, follow_redirects=True)
            response.raise_for_status()
            content = response.content

        # Determine content type
        content_type = response.headers.get("content-type", "image/png")
        if "image/" not in content_type:
            content_type = "image/png"

        # Return with download headers
        return Response(
            content=content,
            media_type=content_type,
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET",
                "Access-Control-Allow-Headers": "*",
                "Cache-Control": "public, max-age=31536000",
            }
        )

    except HTTPException:
        raise
    except httpx.HTTPError as e:
        logger.error(f"HTTP error fetching remote image: {e}")
        raise HTTPException(status_code=502, detail="Failed to fetch remote image")
    except Exception as e:
        logger.error(f"Error in proxy download: {e}")
        raise HTTPException(status_code=500, detail="Proxy download failed")
