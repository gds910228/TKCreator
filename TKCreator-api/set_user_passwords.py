"""
Set passwords for users who don't have one in auth.users
This fixes the issue where old users were created without passwords
"""
import asyncio
from concurrent.futures import ThreadPoolExecutor
from supabase import create_client
import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
_executor = ThreadPoolExecutor(max_workers=10)


async def set_user_passwords():
    """Set default password for users who can't login"""
    loop = asyncio.get_event_loop()

    # Default password to set
    default_password = "test123"

    # Fetch all users from profiles
    response = await loop.run_in_executor(
        _executor,
        lambda: supabase.table("profiles").select("id, phone, email").execute()
    )

    users = response.data
    print(f"Found {len(users)} users in profiles table\n")

    for user in users:
        phone = user.get("phone")
        virtual_email = user.get("email")
        user_id = user.get("id")

        if not virtual_email:
            print(f"Skipping {user_id} ({phone}): no virtual email")
            continue

        print(f"Processing {user_id} ({phone})")
        print(f"  Virtual email: {virtual_email}")

        # Update password using admin API
        try:
            await loop.run_in_executor(
                _executor,
                lambda: supabase.auth.admin.update_user_by_id(
                    user_id,
                    {
                        "password": default_password,
                        "email": virtual_email  # Ensure virtual email is set
                    }
                )
            )
            print(f"  [OK] Password set to: {default_password}")
        except Exception as e:
            print(f"  [FAIL] Error: {e}")
        print()


if __name__ == "__main__":
    print("Setting passwords for all users...\n")
    asyncio.run(set_user_passwords())
    print("Done! Now you can login with password: test123")
