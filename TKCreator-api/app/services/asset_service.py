"""
Asset service - handles file uploads and asset management
"""
from typing import Optional
from datetime import datetime, timedelta
import uuid
import mimetypes

from supabase import create_client, Client

from app.config import settings


# Initialize Supabase client
supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_KEY
)


async def generate_upload_url(
    user_id: str,
    filename: str,
    content_type: str
) -> dict:
    """Generate a presigned URL for uploading"""
    asset_id = str(uuid.uuid4())
    storage_path = f"{user_id}/{asset_id}/{filename}"

    # Generate presigned URL (using Supabase Storage)
    # Note: Supabase doesn't directly support presigned URLs
    # This is a simplified implementation

    upload_url = f"{settings.SUPABASE_URL}/storage/v1/object/{settings.STORAGE_BUCKET}/{storage_path}"

    return {
        "upload_url": upload_url,
        "asset_id": asset_id,
        "expires_at": datetime.utcnow() + timedelta(hours=1)
    }


async def upload_file(
    user_id: str,
    file,
    is_public: bool = False
) -> dict:
    """Upload a file directly"""
    asset_id = str(uuid.uuid4())
    storage_path = f"{user_id}/{asset_id}/{file.filename}"

    # Upload to Supabase Storage
    file_content = await file.read()
    mime_type = file.content_type or mimetypes.guess_type(file.filename)[0]

    supabase.storage.from_(settings.STORAGE_BUCKET).upload(
        storage_path,
        file_content,
        {"content-type": mime_type}
    )

    # Get public URL or signed URL
    if is_public:
        file_url = supabase.storage.from_(settings.STORAGE_BUCKET).get_public_url(storage_path)
    else:
        file_url = supabase.storage.from_(settings.STORAGE_BUCKET).create_signed_url(storage_path, 3600)

    # Determine asset type
    if mime_type and mime_type.startswith("image"):
        asset_type = "image"
    elif mime_type and mime_type.startswith("video"):
        asset_type = "video"
    elif mime_type and mime_type.startswith("audio"):
        asset_type = "audio"
    else:
        asset_type = "document"

    # Create asset record
    asset_data = {
        "id": asset_id,
        "user_id": user_id,
        "type": asset_type,
        "name": file.filename,
        "file_url": file_url,
        "file_size": len(file_content),
        "mime_type": mime_type,
        "storage_path": storage_path,
        "is_public": is_public
    }

    response = supabase.table("assets").insert(asset_data).execute()

    return response.data[0]


async def get_asset(asset_id: str, user_id: str) -> Optional[dict]:
    """Get asset by ID"""
    response = supabase.table("assets").select("*").eq("id", asset_id).or_(f"user_id.eq.{user_id},is_public.eq.true").execute()

    if response.data:
        return response.data[0]
    return None


async def get_user_assets(
    user_id: str,
    page: int = 1,
    limit: int = 20,
    asset_type: Optional[str] = None
) -> dict:
    """Get paginated list of user's assets"""
    offset = (page - 1) * limit

    query = supabase.table("assets").select("*", count="exact").eq("user_id", user_id)

    if asset_type:
        query = query.eq("type", asset_type)

    response = query.order("created_at", desc=True).range(offset, offset + limit - 1).execute()

    return {
        "data": response.data,
        "total": response.count,
        "page": page,
        "limit": limit
    }


async def delete_asset(asset_id: str, user_id: str) -> bool:
    """Delete an asset the caller owns, including its stored bytes."""
    # Ownership is enforced on the lookup itself: the public-asset branch of
    # ``get_asset`` must never be used for deletion, otherwise one user could
    # delete the stored object of another user's public asset.
    response = (
        supabase.table("assets")
        .select("*")
        .eq("id", asset_id)
        .eq("user_id", user_id)
        .execute()
    )
    if not response.data:
        return False

    asset = response.data[0]

    # Bytes may live in object storage (storage_path) or in the legacy local
    # uploads directory (/uploads/<name>).
    storage_path = asset.get("storage_path")
    if storage_path:
        try:
            from app.services import object_storage

            object_storage.object_storage.delete(storage_path, prefix=str(user_id))
        except Exception:  # noqa: BLE001 - the DB row must still be removed
            pass

    file_url = (asset.get("file_url") or "").strip()
    if file_url.startswith("/uploads/"):
        filename = file_url.split("/uploads/", 1)[1]
        if filename and ".." not in filename and "/" not in filename:
            try:
                from pathlib import Path

                local_path = Path("public/uploads") / filename
                if local_path.exists():
                    local_path.unlink()
            except Exception:  # noqa: BLE001
                pass

    supabase.table("assets").delete().eq("id", asset_id).eq("user_id", user_id).execute()

    return True
