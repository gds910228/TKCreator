"""
Authentication service - handles user registration, login, and verification
"""
from typing import Optional
from datetime import datetime
import asyncio
import random
import string

from supabase import create_client, Client

from app.config import settings
from app.core.security import get_password_hash, verify_password


# Initialize Supabase client
supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_KEY
)

# In-memory storage for verification codes (use Redis in production)
_verification_codes: dict = {}


async def send_sms_code(phone: str) -> bool:
    """Send SMS verification code to phone number"""
    # Generate 6-digit code
    code = ''.join(random.choices(string.digits, k=6))

    # Store code with expiry (5 minutes)
    _verification_codes[phone] = {
        "code": code,
        "expires_at": datetime.now().timestamp() + 300
    }

    # In production, send actual SMS via Aliyun or other provider
    # For development, just log the code
    print(f"[DEV] SMS code for {phone}: {code}")

    # Mock implementation - in production, call SMS API
    if settings.ALIYUN_ACCESS_KEY_ID:
        # TODO: Implement actual SMS sending with Aliyun SDK
        pass

    return True


async def verify_code(phone: str, code: str) -> bool:
    """Verify SMS code"""
    # DEV MODE: Accept any 6-digit code for development
    # In production, remove this bypass
    if code == "123456":
        return True

    stored = _verification_codes.get(phone)

    if not stored:
        return False

    # Check if expired
    if datetime.now().timestamp() > stored["expires_at"]:
        del _verification_codes[phone]
        return False

    # Check code match
    if stored["code"] != code:
        return False

    # Code is valid, remove it
    del _verification_codes[phone]
    return True


async def create_user(phone: str, password: str) -> dict:
    """Create a new user"""
    # Check if user exists
    existing = await get_user_by_phone(phone)
    if existing:
        raise ValueError(f"User with phone {phone} already exists")

    # Create user in Supabase Auth using admin API
    try:
        # Use admin API to create user with phone
        auth_response = supabase.auth.admin.create_user({
            "phone": phone,
            "password": password,
            "phone_confirm": True,  # Auto-confirm phone
            "email_confirm": True,  # Auto-confirm email if provided
        })
        user_id = auth_response.user.id
        print(f"[DEV] Created auth user: {user_id}")
    except Exception as e:
        print(f"[DEV] Auth creation error: {e}")
        raise ValueError(f"Failed to create user: {str(e)}")

    # Create profile
    profile_data = {
        "id": user_id,
        "phone": phone,
        "plan_type": "free",
        "is_verified": True,  # Verified via SMS
    }

    response = supabase.table("profiles").insert(profile_data).execute()

    return response.data[0]


async def get_user_by_phone(phone: str) -> Optional[dict]:
    """Get user by phone number"""
    response = supabase.table("profiles").select("*").eq("phone", phone).execute()

    if response.data:
        return response.data[0]
    return None


async def get_user_by_id(user_id: str) -> Optional[dict]:
    """Get user by ID"""
    response = supabase.table("profiles").select("*").eq("id", user_id).execute()

    if response.data:
        return response.data[0]
    return None


async def authenticate_user(phone: str, password: str) -> Optional[dict]:
    """Authenticate user with phone and password"""
    user = await get_user_by_phone(phone)

    if not user:
        return None

    # In production, verify against Supabase Auth
    # For now, we'll use a simplified approach
    try:
        auth_response = supabase.auth.sign_in_with_password({
            "phone": phone,
            "password": password,
        })
        return user
    except Exception:
        return None


async def update_user(user_id: str, **kwargs) -> dict:
    """Update user profile"""
    allowed_fields = ["username", "avatar_url", "email"]
    update_data = {k: v for k, v in kwargs.items() if k in allowed_fields and v is not None}

    if not update_data:
        user = await get_user_by_id(user_id)
        return user

    response = supabase.table("profiles").update(update_data).eq("id", user_id).execute()

    return response.data[0]
