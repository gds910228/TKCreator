"""
Check if video_tasks table has ENUM constraint on model column
And verify what ENUM values exist
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.config import settings
from supabase import create_client

def check_schema():
    """Check database schema for ENUM constraints"""
    print("=" * 60)
    print("Checking Database Schema for ENUM Types")
    print("=" * 60)

    print(f"\n[INFO] Connecting to Supabase:")
    print(f"   URL: {settings.SUPABASE_URL}")

    supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)

    # Check for ENUM types
    print("\n[CHECK] Looking for custom ENUM types...")

    # Try to get column information
    sql_checks = [
        "-- Check if ai_model ENUM type exists",
        "SELECT typname FROM pg_type WHERE typname = 'ai_model';",

        "\n-- Check video_tasks table structure",
        "SELECT column_name, data_type, udt_name ",
        "FROM information_schema.columns ",
        "WHERE table_name = 'video_tasks' ",
        "AND column_name = 'model';",

        "\n-- Check for ENUM values if type exists",
        "SELECT enumlabel FROM pg_enum ",
        "WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ai_model') ",
        "ORDER BY enumsortorder;"
    ]

    print("\n[SQL QUERIES] Please execute these in Supabase SQL Editor:\n")
    for sql in sql_checks:
        print(sql)
        print()

    print("\n" + "=" * 60)
    print("If 'ai_model' ENUM type exists, we need to add image models.")
    print("If it doesn't exist, the model column might be TEXT/VARCHAR.")
    print("=" * 60)

if __name__ == "__main__":
    check_schema()
