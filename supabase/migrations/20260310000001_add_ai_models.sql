-- Add new AI model enum values to match rabbit API models
-- This migration adds support for sora-2, sora-2-pro, veo3, and veo3.1 models

-- Execute these statements one by one in Supabase SQL Editor
-- https://app.supabase.com/project/eynpyvypdjbgragzrack/sql

-- Statement 1: Add sora-2 model
DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE 'sora-2';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Statement 2: Add sora-2-pro model
DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE 'sora-2-pro';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Statement 3: Add veo3 model
DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE 'veo3';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Statement 4: Add veo3.1 model
DO $$ BEGIN
    ALTER TYPE ai_model ADD VALUE 'veo3.1';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Note: The old values (sora2_official, sora2_channel, veo3_fast, veo3_frames) are kept for backward compatibility
-- New code should use the updated values that match the rabbit API documentation
