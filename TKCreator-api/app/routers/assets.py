"""
Asset management router
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from typing import Optional

from app.schemas.user import (
    AssetResponse,
    AssetListResponse,
    UploadUrlResponse,
)
from app.services import asset_service
from app.services.storage_service import storage_service
import uuid as uuid_module

from app.core.security import get_current_user
from app.config import settings

router = APIRouter()

MAX_UPLOAD_BYTES = 50 * 1024 * 1024


def _is_allowed_upload(mime_type: str) -> bool:
    """Only media the generator can actually consume is accepted."""
    if not mime_type:
        return True
    if mime_type.startswith(("image/", "video/", "audio/")):
        return mime_type != "image/svg+xml"
    return False


def _is_uuid(value: str) -> bool:
    """Guard the primary-key lookups so a malformed id answers 404, not 500."""
    try:
        uuid_module.UUID(str(value))
        return True
    except (ValueError, AttributeError, TypeError):
        return False


def _asset_type_for(mime_type: str) -> str:
    if mime_type.startswith("image"):
        return "image"
    if mime_type.startswith("video"):
        return "video"
    if mime_type.startswith("audio"):
        return "audio"
    return "document"


@router.post("/upload-url", response_model=UploadUrlResponse, summary="Get upload URL")
async def get_upload_url(
    filename: str,
    content_type: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a presigned URL for uploading an asset"""
    result = await asset_service.generate_upload_url(
        user_id=current_user["id"],
        filename=filename,
        content_type=content_type
    )
    return UploadUrlResponse(**result)


@router.post("/upload", response_model=AssetResponse, summary="Upload asset directly")
async def upload_asset(
    file: UploadFile = File(...),
    is_public: bool = Form(False),
    current_user: dict = Depends(get_current_user)
):
    """Upload an asset file.

    Bytes are stored in object storage first (long-lived URL); when object
    storage is unavailable the existing local storage is used and a relative
    ``/uploads/...`` path is returned, which stays same-origin behind the
    front-end proxy.
    """
    try:
        import mimetypes
        import uuid

        file_content = await file.read()
        if not file_content:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="上传内容为空")

        mime_type = file.content_type or mimetypes.guess_type(file.filename or "")[0] or ""
        if not _is_allowed_upload(mime_type):
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="仅支持图片、视频与音频文件",
            )
        if len(file_content) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"文件超过上限 {MAX_UPLOAD_BYTES // (1024 * 1024)}MB",
            )

        asset_id = str(uuid.uuid4())
        saved = await storage_service.save_file_persistent(
            file_content,
            file.filename or f"{asset_id}.bin",
            mime_type or None,
            user_id=current_user["id"],
            task_id=asset_id,
        )
        if saved.get("warning"):
            import logging

            logging.warning("asset %s storage fallback: %s", asset_id, saved["warning"])

        file_url = saved["url"]
        if not file_url.startswith(("http://", "https://", "/")):
            file_url = f"/{file_url}"

        asset_type = _asset_type_for(mime_type)

        from supabase import create_client

        supabase_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)
        asset_data = {
            "id": asset_id,
            "user_id": current_user["id"],
            "type": asset_type,
            "name": file.filename,
            "file_url": file_url,
            "file_size": len(file_content),
            "mime_type": mime_type or None,
            "storage_path": saved.get("path"),
            "is_public": is_public,
        }

        response = supabase_client.table("assets").insert(asset_data).execute()

        return AssetResponse(**response.data[0])

    except HTTPException:
        raise
    except Exception as e:
        import logging

        logging.error("Error uploading asset: %s", e)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="素材上传失败，请稍后重试",
        ) from e


@router.get("", response_model=AssetListResponse, summary="Get asset list")
async def get_assets(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    asset_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get list of user's assets"""
    result = await asset_service.get_user_assets(
        user_id=current_user["id"],
        page=page,
        limit=limit,
        asset_type=asset_type
    )
    return AssetListResponse(**result)


@router.get("/{asset_id}", response_model=AssetResponse, summary="Get asset details")
async def get_asset(
    asset_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get details of a specific asset"""
    if not _is_uuid(asset_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found")
    asset = await asset_service.get_asset(asset_id, current_user["id"])
    if not asset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Asset not found"
        )
    return AssetResponse(**asset)


@router.delete("/{asset_id}", summary="Delete asset")
async def delete_asset(
    asset_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete an asset owned by the caller (404 when nothing was deleted)."""
    if not _is_uuid(asset_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="素材不存在或不属于当前用户")
    deleted = await asset_service.delete_asset(asset_id, current_user["id"])
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="素材不存在或不属于当前用户",
        )
    return {"success": True, "message": "Asset deleted"}
