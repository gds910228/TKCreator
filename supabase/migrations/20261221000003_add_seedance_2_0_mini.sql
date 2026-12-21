-- ====================================================================
-- Migration: Ark video model migration (Seedance 1.0 Pro Fast -> 2.0 Mini)
-- Date: 2026-12-21
-- Description:
--   doubao-seedance-1-0-pro-fast reached end of service on the Volcengine Ark
--   platform and is no longer callable; the official replacement listed in the
--   model deprecation notice is doubao-seedance-2-0-mini-260615. Add the
--   replacement value to the ai_model enum; the retired value is kept so
--   historical rows stay readable.
-- ====================================================================

DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'doubao-seedance-2-0-mini-260615';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ====================================================================
-- Verification (run manually):
--   SELECT enumlabel FROM pg_enum
--   WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ai_model')
--   ORDER BY enumsortorder;
-- ====================================================================
