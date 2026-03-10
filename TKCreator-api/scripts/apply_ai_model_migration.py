"""
Apply database migration to add new AI model enum values
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.config import settings
from supabase import create_client

def apply_migration():
    """Apply the migration to add new AI model enum values"""
    print("=" * 60)
    print("Applying migration: Adding new AI model enum values")
    print("=" * 60)

    print(f"\n[INFO] Connecting to Supabase:")
    print(f"   URL: {settings.SUPABASE_URL}")

    # SQL statements to execute
    sql_statements = [
        "DO $$ BEGIN ALTER TYPE ai_model ADD VALUE 'sora-2'; EXCEPTION WHEN duplicate_object THEN null; END $$;",
        "DO $$ BEGIN ALTER TYPE ai_model ADD VALUE 'sora-2-pro'; EXCEPTION WHEN duplicate_object THEN null; END $$;",
        "DO $$ BEGIN ALTER TYPE ai_model ADD VALUE 'veo3'; EXCEPTION WHEN duplicate_object THEN null; END $$;",
        "DO $$ BEGIN ALTER TYPE ai_model ADD VALUE 'veo3.1'; EXCEPTION WHEN duplicate_object THEN null; END $$;"
    ]

    print("\n[WARNING] Supabase Python client cannot execute ALTER TYPE commands.")
    print("   Please execute the SQL manually in Supabase SQL Editor.")
    print("\n[INSTRUCTIONS] Steps to apply migration:")
    print("   1. Go to: https://app.supabase.com/project/eynpyvypdjbgragzrack/sql")
    print("   2. Copy and execute each SQL statement below:\n")

    for i, sql in enumerate(sql_statements, 1):
        print(f"   -- Statement {i}:")
        print(f"   {sql}")
        print()

    print("=" * 60)
    print("After executing these statements, the following AI models will be available:")
    print("   - sora-2")
    print("   - sora-2-pro")
    print("   - veo3")
    print("   - veo3.1")
    print("   - nano_banana_pro (existing)")
    print("   - sora2_official (existing)")
    print("   - sora2_channel (existing)")
    print("=" * 60)

    # Optionally, try to execute via RPC (may not work for ALTER TYPE)
    print("\n[INFO] Attempting to apply migration via RPC...")
    supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)

    for i, sql in enumerate(sql_statements, 1):
        print(f"\n{i}/{len(sql_statements)}: {sql[:80]}...")
        try:
            # This will likely fail for ALTER TYPE, but let's try
            result = supabase.rpc('exec_sql', {'sql': sql}).execute()
            print(f"   [SUCCESS]")
        except Exception as e:
            print(f"   [NOTE] Expected error (ALTER TYPE requires manual execution)")
            print(f"   Please execute manually in SQL Editor as shown above")

    print("\n[SUCCESS] Migration script completed. Please execute SQL manually if needed.")

if __name__ == "__main__":
    apply_migration()
