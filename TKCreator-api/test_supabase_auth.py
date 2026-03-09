"""
Test Supabase authentication directly
"""
from supabase import create_client
import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

# Test data
phone = "+8613800138000"
password = "test123"
virtual_email = "8613800138000@phone.tkcreator.com"

print(f"Testing authentication for phone: {phone}")
print(f"Virtual email: {virtual_email}")
print(f"Password: {password}")
print()

# Try sign in with virtual email
try:
    print("Attempting sign_in_with_password...")
    auth_response = supabase.auth.sign_in_with_password({
        "email": virtual_email,
        "password": password,
    })
    print(f"[SUCCESS] Auth successful!")
    print(f"User ID: {auth_response.user.id}")
    print(f"Email: {auth_response.user.email}")
    print(f"Phone: {auth_response.user.phone}")
except Exception as e:
    print(f"[FAILED] Auth failed: {e}")

print("\n" + "="*50 + "\n")

# Try listing users to check user details
try:
    print("Listing users from auth...")
    users_response = supabase.auth.admin.list_users()

    for user in users_response.users:
        if user.phone == phone or user.email == virtual_email:
            print(f"Found user:")
            print(f"  ID: {user.id}")
            print(f"  Email: {user.email}")
            print(f"  Phone: {user.phone}")
            print(f"  Phone confirmed: {user.phone_confirmed_at}")
            print(f"  Email confirmed: {user.email_confirmed_at}")
            print(f"  Created at: {user.created_at}")
            print(f"  Updated at: {user.updated_at}")
            break
    else:
        print(f"User not found in auth.users")
except Exception as e:
    print(f"[FAILED] List users failed: {e}")
