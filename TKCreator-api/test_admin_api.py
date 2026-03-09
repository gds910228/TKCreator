"""
Test Supabase Admin API permissions
"""
from supabase import create_client
import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")

print(f"Supabase URL: {SUPABASE_URL}")
print(f"Service Key: {SUPABASE_SERVICE_KEY[:20]}...")

# Create admin client
admin_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

user_id = "bfcd361f-ab69-4d37-a4a5-6b11655b22e6"
new_password = "test789"

print(f"\nAttempting to update password for user: {user_id}")

try:
    # Try to update user password
    response = admin_client.auth.admin.update_user_by_id(
        user_id,
        {"password": new_password}
    )
    print(f"[SUCCESS] Password updated successfully")
    print(f"User ID: {response.user.id if hasattr(response, 'user') else 'N/A'}")
except Exception as e:
    print(f"[FAILED] Error: {e}")
    print(f"Error type: {type(e).__name__}")

# Try listing users
print(f"\nAttempting to list users...")
try:
    users = admin_client.auth.admin.list_users()
    print(f"[SUCCESS] Listed {len(users)} users")
except Exception as e:
    print(f"[FAILED] Error: {e}")
    print(f"Error type: {type(e).__name__}")
