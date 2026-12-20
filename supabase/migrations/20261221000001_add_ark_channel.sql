-- ====================================================================
-- Migration: Add Ark (火山方舟) generation channel
-- Date: 2026-12-21
-- Description:
--   1) video_tasks.channel column to record which generation channel a task
--      was dispatched through ('rabbit' default preserves existing rows).
--   2) new ai_model enum values for the Ark image/video models.
-- ====================================================================

-- 1. Channel column (idempotent). Existing rows keep the 'rabbit' default,
--    i.e. behaviour is unchanged for all pre-existing tasks.
ALTER TABLE video_tasks
    ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'rabbit';

-- Optional: make lookups by channel cheap.
CREATE INDEX IF NOT EXISTS idx_video_tasks_channel ON video_tasks(channel);

-- 2. Ark model values on the ai_model enum (idempotent).
--    Ark image model
DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'doubao-seedream-4-5-251128';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Ark video model
DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE IF NOT EXISTS 'doubao-seedance-1-0-pro-fast';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ====================================================================
-- Verification (run manually):
--   SELECT enumlabel FROM pg_enum
--   WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ai_model')
--   ORDER BY enumsortorder;
--   SELECT column_name, data_type, column_default, is_nullable
--   FROM information_schema.columns
--   WHERE table_name = 'video_tasks' AND column_name = 'channel';
-- ====================================================================
