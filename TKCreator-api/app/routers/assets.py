"""
Asset management router
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from typing import Optional

from app.schemas.user import (
    AssetResponse,
    AssetListResponse,
    UploadUrlResponse,
)
from app.services import asset_service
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
    is_public: bool = False,
    current_user: dict = Depends(get_current_user)
):
    """Upload an asset file directly"""
    asset = await asset_service.upload_file(
        user_id=current_user["id"],
        file=file,
        is_public=is_public
    )
    return AssetResponse(**asset)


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
