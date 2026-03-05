-- TKCreator Initial Schema Migration
-- Version: 1.0.0
-- Created: 2026-02-11

-- ============================================
-- 1. Extensions
-- ============================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- 2. Custom Types & Enums
-- ============================================

-- Plan types
CREATE TYPE plan_type AS ENUM ('free', 'starter', 'pro', 'enterprise');

-- Credit transaction types
CREATE TYPE credit_transaction_type AS ENUM ('purchase', 'usage', 'bonus', 'refund', 'expire', 'admin_adjust');

-- Asset types
CREATE TYPE asset_type AS ENUM ('image', 'video', 'audio', 'document');

-- Digital human types
CREATE TYPE digital_human_type AS ENUM ('advanced', 'sora2', 'veo3');

-- Digital human status
CREATE TYPE digital_human_status AS ENUM ('pending', 'active', 'processing', 'failed', 'deleted');

-- Video task types
CREATE TYPE video_task_type AS ENUM ('one_click', 'viral_clone', 'video_model', 'image_model');

-- AI models
CREATE TYPE ai_model AS ENUM ('sora2_official', 'sora2_channel', 'veo3_fast', 'veo3_frames', 'nano_banana_pro');

-- Task status
CREATE TYPE task_status AS ENUM ('pending', 'queued', 'processing', 'completed', 'failed', 'cancelled');

-- TikTok account types
CREATE TYPE tiktok_account_type AS ENUM ('creator', 'business', 'shop');

-- TikTok account status
CREATE TYPE tiktok_account_status AS ENUM ('active', 'expired', 'revoked', 'suspended');

-- Order billing cycle
CREATE TYPE billing_cycle AS ENUM ('monthly', 'yearly', 'one_time');

-- Order status
CREATE TYPE order_status AS ENUM ('pending', 'paid', 'failed', 'refunded', 'cancelled');

-- Publish task status
CREATE TYPE publish_status AS ENUM ('pending', 'pre_checking', 'ready', 'publishing', 'published', 'failed', 'cancelled');

-- ============================================
-- 3. Helper Functions
-- ============================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 4. Tables
-- ============================================

-- Profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255),
  username VARCHAR(50),
  avatar_url TEXT,
  plan_type plan_type DEFAULT 'free',
  is_verified BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_profiles_phone ON profiles(phone);
CREATE INDEX idx_profiles_plan_type ON profiles(plan_type);

-- Credits
CREATE TABLE credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  balance INTEGER DEFAULT 0 CHECK (balance >= 0),
  total_earned INTEGER DEFAULT 0,
  total_used INTEGER DEFAULT 0,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE INDEX idx_credits_user_id ON credits(user_id);
CREATE INDEX idx_credits_expires_at ON credits(expires_at);

-- Credit Transactions
CREATE TABLE credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  type credit_transaction_type NOT NULL,
  description TEXT,
  related_task_id UUID,
  related_order_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_credit_trans_user_id ON credit_transactions(user_id);
CREATE INDEX idx_credit_trans_type ON credit_transactions(type);
CREATE INDEX idx_credit_trans_created_at ON credit_transactions(created_at DESC);

-- Balances
CREATE TABLE balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  available DECIMAL(10, 2) DEFAULT 0.00 CHECK (available >= 0),
  frozen DECIMAL(10, 2) DEFAULT 0.00 CHECK (frozen >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Orders
CREATE SEQUENCE order_seq START 1;

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number VARCHAR(50) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plan_type plan_type NOT NULL,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount >= 0),
  currency VARCHAR(10) DEFAULT 'USD',
  credits INTEGER NOT NULL CHECK (credits > 0),
  billing_cycle billing_cycle DEFAULT 'monthly',
  status order_status DEFAULT 'pending',
  payment_method VARCHAR(20),
  payment_id VARCHAR(100),
  valid_from DATE,
  valid_to DATE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ
);

CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_order_number ON orders(order_number);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);

-- Assets
CREATE TABLE assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type asset_type NOT NULL,
  name VARCHAR(255),
  description TEXT,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  mime_type VARCHAR(100),
  width INTEGER,
  height INTEGER,
  duration FLOAT,
  thumbnail_url TEXT,
  is_public BOOLEAN DEFAULT false,
  storage_path TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX idx_assets_user_id ON assets(user_id);
CREATE INDEX idx_assets_type ON assets(type);
CREATE INDEX idx_assets_created_at ON assets(created_at DESC);
CREATE INDEX idx_assets_expires_at ON assets(expires_at);

-- Digital Humans
CREATE TABLE digital_humans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  type digital_human_type NOT NULL,
  avatar_url TEXT,
  voice_id VARCHAR(100),
  voice_settings JSONB DEFAULT '{}',
  appearance_settings JSONB DEFAULT '{}',
  sample_video_url TEXT,
  is_public BOOLEAN DEFAULT false,
  status digital_human_status DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_digital_humans_user_id ON digital_humans(user_id);
CREATE INDEX idx_digital_humans_type ON digital_humans(type);
CREATE INDEX idx_digital_humans_is_public ON digital_humans(is_public);

-- Video Tasks
CREATE TABLE video_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  task_type video_task_type NOT NULL,
  model ai_model NOT NULL,
  status task_status DEFAULT 'pending',
  input_params JSONB NOT NULL DEFAULT '{}',
  output_urls TEXT[],
  thumbnail_urls TEXT[],
  credits_cost INTEGER DEFAULT 0,
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  error_code VARCHAR(50),
  error_message TEXT,
  external_task_id VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_video_tasks_user_id ON video_tasks(user_id);
CREATE INDEX idx_video_tasks_status ON video_tasks(status);
CREATE INDEX idx_video_tasks_task_type ON video_tasks(task_type);
CREATE INDEX idx_video_tasks_created_at ON video_tasks(created_at DESC);
CREATE INDEX idx_video_tasks_external_task_id ON video_tasks(external_task_id);

-- TikTok Accounts
CREATE TABLE tiktok_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tiktok_user_id VARCHAR(100) NOT NULL,
  username VARCHAR(100),
  display_name VARCHAR(200),
  avatar_url TEXT,
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  region VARCHAR(10) DEFAULT 'US',
  account_type tiktok_account_type DEFAULT 'creator',
  status tiktok_account_status DEFAULT 'active',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, tiktok_user_id)
);

CREATE INDEX idx_tiktok_accounts_user_id ON tiktok_accounts(user_id);
CREATE INDEX idx_tiktok_accounts_status ON tiktok_accounts(status);

-- Products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  image_url TEXT,
  product_url TEXT,
  price DECIMAL(10, 2),
  currency VARCHAR(10) DEFAULT 'USD',
  tiktok_product_id VARCHAR(100),
  category VARCHAR(50),
  status VARCHAR(20) DEFAULT 'active',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_products_user_id ON products(user_id);
CREATE INDEX idx_products_status ON products(status);

-- Publish Tasks
CREATE TABLE publish_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tiktok_account_id UUID REFERENCES tiktok_accounts(id) ON DELETE SET NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  video_asset_id UUID REFERENCES assets(id) ON DELETE SET NULL,
  video_title VARCHAR(4000),
  product_title VARCHAR(30),
  pre_check BOOLEAN DEFAULT true,
  scheduled_at TIMESTAMPTZ,
  status publish_status DEFAULT 'pending',
  tiktok_post_id VARCHAR(100),
  tiktok_post_url TEXT,
  error_code VARCHAR(50),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_publish_tasks_user_id ON publish_tasks(user_id);
CREATE INDEX idx_publish_tasks_status ON publish_tasks(status);
CREATE INDEX idx_publish_tasks_scheduled_at ON publish_tasks(scheduled_at);

-- ============================================
-- 5. Triggers
-- ============================================

-- Profiles updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Credits updated_at
CREATE TRIGGER update_credits_updated_at
  BEFORE UPDATE ON credits
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Balances updated_at
CREATE TRIGGER update_balances_updated_at
  BEFORE UPDATE ON balances
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Digital humans updated_at
CREATE TRIGGER update_digital_humans_updated_at
  BEFORE UPDATE ON digital_humans
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- TikTok accounts updated_at
CREATE TRIGGER update_tiktok_accounts_updated_at
  BEFORE UPDATE ON tiktok_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Products updated_at
CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Order number generator
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.order_number := 'ORD' || TO_CHAR(NOW(), 'YYYYMMDD') || LPAD(nextval('order_seq')::TEXT, 6, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER generate_order_number_trigger
  BEFORE INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION generate_order_number();

-- ============================================
-- 6. Business Functions
-- ============================================

-- Grant initial credits to new users
CREATE OR REPLACE FUNCTION grant_initial_credits()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO credits (user_id, balance, total_earned, expires_at)
  VALUES (NEW.id, 20, 20, NOW() + INTERVAL '30 days');

  INSERT INTO balances (user_id, available, frozen)
  VALUES (NEW.id, 0.00, 0.00);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER grant_initial_credits_trigger
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION grant_initial_credits();

-- Deduct credits
CREATE OR REPLACE FUNCTION deduct_credits(
  p_user_id UUID,
  p_amount INTEGER,
  p_task_id UUID DEFAULT NULL,
  p_description TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_balance INTEGER;
BEGIN
  SELECT balance INTO v_balance
  FROM credits
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_balance IS NULL THEN
    RAISE EXCEPTION 'User credits not found';
  END IF;

  IF v_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient credits: has %, needs %', v_balance, p_amount;
  END IF;

  UPDATE credits
  SET
    balance = balance - p_amount,
    total_used = total_used + p_amount,
    updated_at = NOW()
  WHERE user_id = p_user_id;

  INSERT INTO credit_transactions (user_id, amount, balance_after, type, description, related_task_id)
  VALUES (
    p_user_id,
    -p_amount,
    v_balance - p_amount,
    'usage',
    p_description,
    p_task_id
  );

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add credits
CREATE OR REPLACE FUNCTION add_credits(
  p_user_id UUID,
  p_amount INTEGER,
  p_type credit_transaction_type,
  p_order_id UUID DEFAULT NULL,
  p_description TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_balance INTEGER;
BEGIN
  SELECT balance INTO v_balance
  FROM credits
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_balance IS NULL THEN
    RAISE EXCEPTION 'User credits not found';
  END IF;

  UPDATE credits
  SET
    balance = balance + p_amount,
    total_earned = total_earned + p_amount,
    updated_at = NOW()
  WHERE user_id = p_user_id;

  INSERT INTO credit_transactions (user_id, amount, balance_after, type, description, related_order_id)
  VALUES (
    p_user_id,
    p_amount,
    v_balance + p_amount,
    p_type,
    p_description,
    p_order_id
  );

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check credits balance
CREATE OR REPLACE FUNCTION check_credits_balance(
  p_user_id UUID,
  p_required_amount INTEGER
)
RETURNS BOOLEAN AS $$
DECLARE
  v_balance INTEGER;
BEGIN
  SELECT balance INTO v_balance
  FROM credits
  WHERE user_id = p_user_id;

  RETURN v_balance >= p_required_amount;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 7. Row Level Security (RLS)
-- ============================================

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE digital_humans ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiktok_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE publish_tasks ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Credits policies
CREATE POLICY "Users can view own credits"
  ON credits FOR SELECT
  USING (auth.uid() = user_id);

-- Credit transactions policies
CREATE POLICY "Users can view own transactions"
  ON credit_transactions FOR SELECT
  USING (auth.uid() = user_id);

-- Balances policies
CREATE POLICY "Users can view own balance"
  ON balances FOR SELECT
  USING (auth.uid() = user_id);

-- Orders policies
CREATE POLICY "Users can view own orders"
  ON orders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create orders"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Assets policies
CREATE POLICY "Users can view own and public assets"
  ON assets FOR SELECT
  USING (auth.uid() = user_id OR is_public = true);

CREATE POLICY "Users can upload assets"
  ON assets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own assets"
  ON assets FOR DELETE
  USING (auth.uid() = user_id);

-- Digital humans policies
CREATE POLICY "Users can view own and public digital humans"
  ON digital_humans FOR SELECT
  USING (auth.uid() = user_id OR is_public = true);

CREATE POLICY "Users can create digital humans"
  ON digital_humans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own digital humans"
  ON digital_humans FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own digital humans"
  ON digital_humans FOR DELETE
  USING (auth.uid() = user_id);

-- Video tasks policies
CREATE POLICY "Users can view own tasks"
  ON video_tasks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create tasks"
  ON video_tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tasks"
  ON video_tasks FOR UPDATE
  USING (auth.uid() = user_id);

-- TikTok accounts policies
CREATE POLICY "Users can view own tiktok accounts"
  ON tiktok_accounts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own tiktok accounts"
  ON tiktok_accounts FOR ALL
  USING (auth.uid() = user_id);

-- Products policies
CREATE POLICY "Users can manage own products"
  ON products FOR ALL
  USING (auth.uid() = user_id);

-- Publish tasks policies
CREATE POLICY "Users can view own publish tasks"
  ON publish_tasks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create publish tasks"
  ON publish_tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================
-- 8. Storage Buckets (Run in Supabase Dashboard)
-- ============================================
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('assets', 'assets', false);

-- Storage policies for assets bucket
-- CREATE POLICY "Users can upload own assets"
--   ON storage.objects FOR INSERT
--   WITH CHECK (bucket_id = 'assets' AND auth.uid()::text = (storage.foldername(name))[1]);

-- CREATE POLICY "Users can view own assets"
--   ON storage.objects FOR SELECT
--   USING (bucket_id = 'assets' AND auth.uid()::text = (storage.foldername(name))[1]);
