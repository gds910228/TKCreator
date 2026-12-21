-- ====================================================================
-- Migration: Ark image model migration (Seedream 4.5 -> Seedream 5.0 pro)
-- Date: 2026-12-21
-- Description:
--   doubao-seedream-4-5-251128 stopped new purchases (EOM) on the Volcengine
--   Ark platform, so it can no longer be activated for new business use; the
--   official replacement listed in the model deprecation notice is
--   doubao-seedream-5-0-pro-260628. Add the replacement value to the ai_model
--   enum; the retired value is kept so historical rows stay readable.
-- ====================================================================

DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'doubao-seedream-5-0-pro-260628';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ====================================================================
-- Verification (run manually):
--   SELECT enumlabel FROM pg_enum
--   WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ai_model')
--   ORDER BY enumsortorder;
-- ====================================================================
