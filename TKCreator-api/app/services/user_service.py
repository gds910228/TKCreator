"""
User service - handles user profile operations
"""
from typing import Optional

from supabase import create_client, Client

from app.config import settings


# Initialize Supabase client
supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_KEY
)


async def get_user(user_id: str) -> Optional[dict]:
    """Get user by ID with credits"""
    # Get user profile
    response = supabase.table("profiles").select("*").eq("id", user_id).execute()

    if not response.data:
        return None

    user = response.data[0]

    # Get user credits
    credits_response = supabase.table("credits").select("balance").eq("user_id", user_id).execute()
    if credits_response.data:
        user["credits"] = credits_response.data[0].get("balance", 0)
    else:
        user["credits"] = 0

    return user


async def update_user(user_id: str, **kwargs) -> dict:
    """Update user profile"""
    allowed_fields = ["username", "avatar_url", "email"]
    update_data = {k: v for k, v in kwargs.items() if k in allowed_fields and v is not None}

    if not update_data:
        return await get_user(user_id)

    response = supabase.table("profiles").update(update_data).eq("id", user_id).execute()

    return response.data[0]
