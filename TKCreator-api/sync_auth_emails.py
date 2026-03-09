"""
Fix script: Sync virtual email to auth.users table
Run this script to update auth.users for existing users
"""
import asyncio
from concurrent.futures import ThreadPoolExecutor
from supabase import create_client
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
_executor = ThreadPoolExecutor(max_workers=10)


async def sync_auth_emails():
    """Sync virtual email to auth.users table"""
    loop = asyncio.get_event_loop()

    # Fetch all users from profiles
    response = await loop.run_in_executor(
        _executor,
        lambda: supabase.table("profiles").select("id, phone, email").execute()
    )

    users = response.data
    print(f"Found {len(users)} users in profiles table")

    updated_count = 0
    for user in users:
        phone = user.get("phone")
        virtual_email = user.get("email")
        user_id = user.get("id")

        # Skip if no virtual email
        if not virtual_email:
            print(f"User {user_id} ({phone}): no virtual email, skipping")
            continue

        # Update auth.users using admin API
        try:
            await loop.run_in_executor(
                _executor,
                lambda: supabase.auth.admin.update_user_by_id(
                    user_id,
                    {"email": virtual_email}
                )
            )
            print(f"[OK] Synced auth user {user_id} ({phone}) with virtual email: {virtual_email}")
            updated_count += 1
        except Exception as e:
            print(f"[FAIL] Failed to sync auth user {user_id}: {e}")

    print(f"\nTotal synced: {updated_count} auth users")


if __name__ == "__main__":
    print("Starting auth.users email sync...\n")
    asyncio.run(sync_auth_emails())
    print("\nDone!")
