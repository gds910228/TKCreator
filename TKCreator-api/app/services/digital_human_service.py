"""
Digital human service - handles digital human avatar management
"""
from typing import Optional, List

from supabase import create_client, Client

from app.config import settings


# Initialize Supabase client
supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_KEY
)


async def create_digital_human(
    user_id: str,
    name: str,
    type: str,
    avatar_url: Optional[str] = None,
    voice_id: Optional[str] = None,
    voice_settings: Optional[dict] = None,
    appearance_settings: Optional[dict] = None,
    is_public: bool = False
) -> dict:
    """Create a new digital human"""
    human_data = {
        "user_id": user_id,
        "name": name,
        "type": type,
        "avatar_url": avatar_url,
        "voice_id": voice_id,
        "voice_settings": voice_settings or {},
        "appearance_settings": appearance_settings or {},
        "is_public": is_public,
        "status": "processing"  # Will be updated when creation is complete
    }

    response = supabase.table("digital_humans").insert(human_data).execute()
    human = response.data[0]

    # Trigger async creation task
    await _trigger_digital_human_creation(human["id"], human_data)

    return human


async def get_digital_human(human_id: str, user_id: str) -> Optional[dict]:
    """Get digital human by ID"""
    response = supabase.table("digital_humans").select("*").eq("id", human_id).or_(f"user_id.eq.{user_id},is_public.eq.true").execute()

    if response.data:
        return response.data[0]
    return None


async def get_digital_humans(user_id: str, include_public: bool = True) -> List[dict]:
    """Get list of user's digital humans and optionally public ones"""
    if include_public:
        # Get user's own + public ones
        response = supabase.table("digital_humans").select("*").or_(f"user_id.eq.{user_id},is_public.eq.true").eq("status", "active").order("created_at", desc=True).execute()
    else:
        response = supabase.table("digital_humans").select("*").eq("user_id", user_id).eq("status", "active").order("created_at", desc=True).execute()

    return response.data


async def delete_digital_human(human_id: str, user_id: str) -> bool:
    """Delete a digital human"""
    response = supabase.table("digital_humans").delete().eq("id", human_id).eq("user_id", user_id).execute()

    return len(response.data) > 0


async def _trigger_digital_human_creation(human_id: str, human_data: dict):
    """Trigger async digital human creation task"""
    import asyncio

    async def mock_creation():
        """Mock digital human creation process"""
        await asyncio.sleep(5)  # Simulate processing time

        # Update status to active
        supabase.table("digital_humans").update({
            "status": "active",
            "sample_video_url": f"https://storage.example.com/digital-human/{human_id}/sample.mp4"
        }).eq("id", human_id).execute()

    asyncio.create_task(mock_creation())
