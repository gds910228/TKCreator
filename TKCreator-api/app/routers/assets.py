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
from app.core.security import get_current_user

router = APIRouter()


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
    """Upload an asset file directly to local storage"""
    try:
        # Read file content
        file_content = await file.read()

        # Save to local storage
        file_url = await storage_service.save_file(
            file_content=file_content,
            filename=file.filename,
            content_type=file.content_type
        )

        # Create full URL (prepend host if needed)
        from app.config import settings
        if not file_url.startswith('http'):
            file_url = f"http://{settings.HOST}:{settings.PORT}{file_url}"

        # Determine asset type
        import mimetypes
        mime_type = file.content_type or mimetypes.guess_type(file.filename)[0]

        if mime_type and mime_type.startswith("image"):
            asset_type = "image"
        elif mime_type and mime_type.startswith("video"):
            asset_type = "video"
        elif mime_type and mime_type.startswith("audio"):
            asset_type = "audio"
        else:
            asset_type = "document"

        # Create asset record in database
        from supabase import create_client
        supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)

        asset_data = {
            "id": str(__import__('uuid').uuid4()),
            "user_id": current_user["id"],
            "type": asset_type,
            "name": file.filename,
            "file_url": file_url,
            "file_size": len(file_content),
            "is_public": is_public
        }

        response = supabase.table("assets").insert(asset_data).execute()

        return AssetResponse(**response.data[0])

    except Exception as e:
        import logging
        logging.error(f"Error uploading asset: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload asset: {str(e)}"
        )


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
    """Delete an asset"""
    await asset_service.delete_asset(asset_id, current_user["id"])
    return {"success": True, "message": "Asset deleted"}
