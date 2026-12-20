"""
Authentication service - handles user registration, login, and verification
"""
from typing import Optional
from datetime import datetime
import asyncio
import random
import string
import uuid

from supabase import create_client, Client
from concurrent.futures import ThreadPoolExecutor

from app.config import settings
from app.core.security import get_password_hash, verify_password


# Initialize Supabase client (only if not in mock mode)
supabase: Optional[Client] = None
if not settings.MOCK_MODE:
    try:
        supabase = create_client(
            settings.SUPABASE_URL,
            settings.SUPABASE_SERVICE_KEY
        )
        print(f"[INFO] Supabase client initialized: {settings.SUPABASE_URL}")
    except Exception as e:
        print(f"[WARNING] Failed to initialize Supabase client: {e}")
        print(f"[INFO] Running in MOCK_MODE (in-memory storage)")

# Service-role client used for privileged writes. It is kept separate from
# ``supabase`` on purpose: supabase-py keeps the signed-in user's session on the
# client after ``sign_in_with_password``, and any later table write through that
# client would run as that user (and be rejected by Row Level Security) instead
# of as the service role. Password verification therefore uses ``supabase`` while
# everything privileged uses ``service_client``.
service_client: Optional[Client] = None
if supabase is not None:
    try:
        service_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)
    except Exception as error:  # pragma: no cover - surfaced at startup
        print(f"[WARNING] Failed to initialize service-role client: {error}")


# Thread pool for blocking Supabase calls
_executor = ThreadPoolExecutor(max_workers=10)

# In-memory storage for verification codes (use Redis in production)
_verification_codes: dict = {}

# In-memory storage for mock mode
_mock_users: dict = {}
_mock_user_profiles: dict = {}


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
    # Development bypass: only active when explicitly enabled AND the caller
    # uses the configured code. It is disabled by default so a deployment that
    # accepts real users cannot be entered with a known constant.
    if (
        settings.DEV_SMS_CODE_ENABLED
        and settings.DEV_SMS_FIXED_CODE
        and code == settings.DEV_SMS_FIXED_CODE
    ):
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
        raise ValueError("该手机号已注册，请直接登录")

    # Mock mode: Use in-memory storage WITHOUT password hashing
    if settings.MOCK_MODE or supabase is None:
        user_id = str(uuid.uuid4())
        user_data = {
            "id": user_id,
            "phone": phone,
            # Store password directly in mock mode (no hashing)
            "password": password,
            "plan_type": "free",
            "is_verified": True,
            "created_at": datetime.now().isoformat(),
        }
        _mock_users[phone] = user_data
        _mock_user_profiles[user_id] = user_data
        print(f"[MOCK] Created user: {phone} with ID: {user_id}")
        return user_data

    # Create user in Supabase Auth using admin API
    loop = asyncio.get_event_loop()
    phone_email = None
    try:
        # Generate a virtual email for password login (phone must be in email format)
        # Format: {phone_without_plus}@phone.tkcreator.com
        phone_email = f"{phone.replace('+', '')}@phone.tkcreator.com"

        # Use admin API to create user with virtual email and real phone
        auth_response = await loop.run_in_executor(
            _executor,
            lambda: service_client.auth.admin.create_user({
                "email": phone_email,  # Virtual email for password login
                "phone": phone,        # Real phone for OTP
                "password": password,
                "email_confirm": True,
                "phone_confirm": True,
            })
        )
        user_id = auth_response.user.id
        print(f"[DEV] Created auth user: {user_id}")
    except Exception as e:
        print(f"[DEV] Auth creation error: {e}")
        raise ValueError(f"Failed to create user: {str(e)}")

    # Create profile with virtual email
    profile_data = {
        "id": user_id,
        "phone": phone,
        "email": phone_email,  # Store virtual email in profiles table too
        "plan_type": "free",
        "is_verified": True,  # Verified via SMS
    }

    response = await loop.run_in_executor(
        _executor,
        lambda: service_client.table("profiles").insert(profile_data).execute()
    )

    return response.data[0]


async def get_user_by_phone(phone: str) -> Optional[dict]:
    """Get user by phone number"""
    # Mock mode: Use in-memory storage
    if settings.MOCK_MODE or supabase is None:
        return _mock_users.get(phone)

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(
        _executor,
        lambda: service_client.table("profiles").select("*").eq("phone", phone).execute()
    )

    if response.data:
        return response.data[0]
    return None


async def get_user_by_id(user_id: str) -> Optional[dict]:
    """Get user by ID with credits"""
    # Mock mode: Use in-memory storage
    if settings.MOCK_MODE or supabase is None:
        return _mock_user_profiles.get(user_id)

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(
        _executor,
        lambda: service_client.table("profiles").select("*").eq("id", user_id).execute()
    )

    if response.data:
        user = response.data[0]

        # Get user credits
        credits_response = await loop.run_in_executor(
            _executor,
            lambda: service_client.table("credits").select("balance").eq("user_id", user_id).execute()
        )
        if credits_response.data:
            user["credits"] = credits_response.data[0].get("balance", 0)
        else:
            user["credits"] = 0

        return user
    return None


async def authenticate_user(phone: str, password: str) -> Optional[dict]:
    """Authenticate user with phone and password"""
    user = await get_user_by_phone(phone)

    if not user:
        return None

    # Mock mode: Simple password comparison (no hashing)
    if settings.MOCK_MODE or supabase is None:
        stored_password = user.get("password", "")
        if password == stored_password:
            return user
        return None

    # Production mode: Verify against Supabase Auth
    # Use virtual email for password login
    phone_email = f"{phone.replace('+', '')}@phone.tkcreator.com"
    loop = asyncio.get_event_loop()
    try:
        auth_response = await loop.run_in_executor(
            _executor,
            lambda: supabase.auth.sign_in_with_password({
                "email": phone_email,
                "password": password,
            })
        )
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

    # Mock mode: Update in-memory storage
    if settings.MOCK_MODE or supabase is None:
        if user_id in _mock_user_profiles:
            _mock_user_profiles[user_id].update(update_data)
            # Also update in phone index if phone exists
            phone = _mock_user_profiles[user_id].get("phone")
            if phone and phone in _mock_users:
                _mock_users[phone].update(update_data)
            return _mock_user_profiles[user_id]
        return await get_user_by_id(user_id)

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(
        _executor,
        lambda: service_client.table("profiles").update(update_data).eq("id", user_id).execute()
    )

    return response.data[0]


async def change_password(user_id: str, current_password: str, new_password: str) -> bool:
    """
    Change user password

    Args:
        user_id: User ID
        current_password: Current password for verification
        new_password: New password to set

    Returns:
        bool: True if password changed successfully

    Raises:
        ValueError: If current password is incorrect
    """
    import sys
    print(f"[DEBUG auth_service] change_password called for user: {user_id}", file=sys.stderr)
    print(f"[DEBUG auth_service] MOCK_MODE: {settings.MOCK_MODE}", file=sys.stderr)

    # Mock mode: Update in-memory storage
    if settings.MOCK_MODE or supabase is None:
        print(f"[DEBUG auth_service] Using MOCK mode", file=sys.stderr)
        # Find user by ID
        user = None
        for phone, data in _mock_users.items():
            if data.get("id") == user_id:
                user = data
                break

        if not user:
            print(f"[DEBUG auth_service] User not found in mock storage", file=sys.stderr)
            raise ValueError("User not found")

        # Verify current password
        if not verify_password(current_password, user.get("hashed_password", "")):
            print(f"[DEBUG auth_service] Current password verification failed", file=sys.stderr)
            raise ValueError("当前密码错误")

        # Update password
        _mock_users[phone]["hashed_password"] = get_password_hash(new_password)
        print(f"[DEBUG auth_service] Password updated in mock storage", file=sys.stderr)
        return True

    # Production mode: Use Supabase Auth Admin API
    print(f"[DEBUG auth_service] Using Production mode (Supabase)", file=sys.stderr)
    try:
        # First, verify current password by attempting to sign in
        loop = asyncio.get_event_loop()

        # Get user phone and email from profiles table
        print(f"[DEBUG auth_service] Fetching user data from profiles...", file=sys.stderr)
        profile_response = await loop.run_in_executor(
            _executor,
            lambda: service_client.table("profiles").select("phone, email").eq("id", user_id).single().execute()
        )

        if not profile_response.data:
            print(f"[DEBUG auth_service] User profile not found", file=sys.stderr)
            raise ValueError("User not found")

        phone = profile_response.data.get("phone")
        email = profile_response.data.get("email")

        # Generate virtual email if not exists
        if not email:
            email = f"{phone.replace('+', '')}@phone.tkcreator.com"

        print(f"[DEBUG auth_service] User phone: {phone}, virtual email: {email}", file=sys.stderr)

        # Verify current password using virtual email
        print(f"[DEBUG auth_service] Verifying current password...", file=sys.stderr)
        try:
            await loop.run_in_executor(
                _executor,
                lambda: supabase.auth.sign_in_with_password({
                    "email": email,  # Use virtual email instead of phone
                    "password": current_password,
                })
            )
            print(f"[DEBUG auth_service] Current password verified", file=sys.stderr)
        except Exception as e:
            print(f"[DEBUG auth_service] Current password verification failed: {e}", file=sys.stderr)
            raise ValueError("当前密码错误")

        # Update password using Supabase Admin API
        # Create a fresh admin client to avoid conflicts with sign_in_with_password
        print(f"[DEBUG auth_service] Creating fresh admin client for password update...", file=sys.stderr)
        await loop.run_in_executor(
            _executor,
            lambda: admin_client.auth.admin.update_user_by_id(
                user_id,
                {"password": new_password}
            )
        )
        print(f"[DEBUG auth_service] Password updated successfully", file=sys.stderr)

        return True

    except ValueError:
        raise
    except Exception as e:
        print(f"[ERROR] Failed to change password: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc(file=sys.stderr)
        raise ValueError("修改密码失败，请稍后重试")


async def reset_password(user_id: str, new_password: str) -> bool:
    """
    Reset user password (without verifying current password)
    Used in password reset flow with SMS verification

    Args:
        user_id: User ID
        new_password: New password to set

    Returns:
        bool: True if password reset successfully

    Raises:
        ValueError: If user not found or reset fails
    """
    import sys
    print(f"[DEBUG auth_service] reset_password called for user: {user_id}", file=sys.stderr)
    print(f"[DEBUG auth_service] MOCK_MODE: {settings.MOCK_MODE}", file=sys.stderr)

    # Mock mode: Update in-memory storage
    if settings.MOCK_MODE or supabase is None:
        # Find user by ID
        user = None
        for phone, data in _mock_users.items():
            if data.get("id") == user_id:
                user = data
                break

        if not user:
            print(f"[DEBUG auth_service] User not found in mock storage", file=sys.stderr)
            raise ValueError("用户不存在")

        # Update password (direct storage in mock mode)
        _mock_users[phone]["password"] = new_password
        print(f"[DEBUG auth_service] Password reset in mock storage", file=sys.stderr)
        return True

    # Production mode: Use Supabase Auth Admin API
    print(f"[DEBUG auth_service] Using Production mode (Supabase)", file=sys.stderr)
    try:
        # Update password using Supabase Admin API
        print(f"[DEBUG auth_service] Resetting password via Supabase Admin API...", file=sys.stderr)
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(
            _executor,
            lambda: service_client.auth.admin.update_user_by_id(
                user_id,
                {"password": new_password}
            )
        )
        print(f"[DEBUG auth_service] Password reset successfully", file=sys.stderr)
        return True

    except ValueError:
        raise
    except Exception as e:
        print(f"[ERROR] Failed to reset password: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc(file=sys.stderr)
        raise ValueError("重置密码失败，请稍后重试")
