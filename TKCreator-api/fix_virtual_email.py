"""
Fix script: Add virtual email to existing users who don't have one
Run this script to update existing users in the database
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


async def fix_virtual_emails():
    """Add virtual email to users who don't have one"""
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
        current_email = user.get("email")
        user_id = user.get("id")

        # Skip if no phone or already has email
        if not phone:
            continue

        if current_email:
            print(f"User {user_id} ({phone}): already has email: {current_email}")
            continue

        # Generate virtual email
        phone_email = f"{phone.replace('+', '')}@phone.tkcreator.com"

        # Update profile
        try:
            await loop.run_in_executor(
                _executor,
                lambda: supabase.table("profiles").update({"email": phone_email}).eq("id", user_id).execute()
            )
            print(f"[OK] Updated user {user_id} ({phone}) with virtual email: {phone_email}")
            updated_count += 1
        except Exception as e:
            print(f"[FAIL] Failed to update user {user_id}: {e}")

    print(f"\nTotal updated: {updated_count} users")


if __name__ == "__main__":
    print("Starting virtual email fix...\n")
    asyncio.run(fix_virtual_emails())
    print("\nDone!")
