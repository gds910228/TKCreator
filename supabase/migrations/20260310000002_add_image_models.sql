-- ====================================================================
-- Migration: Add Image Model Enum Values (FINAL - CORRECTED)
-- Date: 2026-03-10
-- Description: Adds Nano Banana and Flux Kontext image models to ai_model ENUM type
-- ====================================================================

-- Nano Banana Series (4 models)
DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'nano-banana';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'nano-banana-pro';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'nano-banana-pro-2k';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'nano-banana-pro-4k';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Flux Kontext Series (2 models)
DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'flux-kontext-pro';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'flux-kontext-max';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ====================================================================
-- Verification Query
-- ====================================================================
-- Run this to verify all enum values have been added:
--
-- SELECT enumlabel FROM pg_enum
-- WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ai_model')
-- ORDER BY enumsortorder;
--
-- Expected output should include (total 11 models):
--
-- Video Models (4):
--   - sora-2
--   - sora-2-pro
--   - veo3
--   - veo3.1
--
-- Image Models (6):
--   - nano-banana
--   - nano-banana-pro
--   - nano-banana-pro-2k
--   - nano-banana-pro-4k
--   - flux-kontext-pro
--   - flux-kontext-max
--
-- Other models (1):
--   - nano_banana_pro (old, can be kept)
-- ====================================================================
