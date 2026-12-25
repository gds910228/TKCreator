/**
 * TKCreator Database Types
 * Auto-generated from Supabase schema
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// ============================================
// Enums
// ============================================

export type PlanType = 'free' | 'starter' | 'pro' | 'enterprise'
export type CreditTransactionType = 'purchase' | 'usage' | 'bonus' | 'refund' | 'expire' | 'admin_adjust'
export type AssetType = 'image' | 'video' | 'audio' | 'document'
export type DigitalHumanType = 'advanced' | 'sora2' | 'veo3'
export type DigitalHumanStatus = 'pending' | 'active' | 'processing' | 'failed' | 'deleted'
export type VideoTaskType = 'one_click' | 'viral_clone' | 'video_model' | 'image_model'
export type GenerationChannel = 'rabbit' | 'ark'
export type VideoMode = 'first_frame' | 'first_last' | 'reference_images'
export type AIModel =
  | 'sora-2' | 'sora-2-pro' | 'veo3' | 'veo3.1'
  | 'doubao-seedance-2-0-mini-260615'
  | 'doubao-seedream-5-0-pro-260628'
  | 'nano_banana_pro' | 'nano-banana' | 'nano-banana-pro'
  | 'nano-banana-pro-2k' | 'nano-banana-pro-4k'
  | 'flux-kontext-pro' | 'flux-kontext-max'
export type TaskStatus = 'pending' | 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled'
export type TikTokAccountType = 'creator' | 'business' | 'shop'
export type TikTokAccountStatus = 'active' | 'expired' | 'revoked' | 'suspended'
export type BillingCycle = 'monthly' | 'yearly' | 'one_time'
export type OrderStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled'
export type PublishStatus = 'pending' | 'pre_checking' | 'ready' | 'publishing' | 'published' | 'failed' | 'cancelled'

// ============================================
// Table Row Types
// ============================================

export interface Profile {
  id: string
  phone: string
  email: string | null
  username: string | null
  avatar_url: string | null
  plan_type: PlanType
  is_verified: boolean
  metadata: Json
  created_at: string
  updated_at: string
}

export interface Credit {
  id: string
  user_id: string
  balance: number
  total_earned: number
  total_used: number
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface CreditTransaction {
  id: string
  user_id: string
  amount: number
  balance_after: number
  type: CreditTransactionType
  description: string | null
  related_task_id: string | null
  related_order_id: string | null
  created_at: string
}

export interface Balance {
  id: string
  user_id: string
  available: number
  frozen: number
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  order_number: string
  user_id: string
  plan_type: PlanType
  amount: number
  currency: string
  credits: number
  billing_cycle: BillingCycle
  status: OrderStatus
  payment_method: string | null
  payment_id: string | null
  valid_from: string | null
  valid_to: string | null
  metadata: Json
  created_at: string
  paid_at: string | null
  refunded_at: string | null
}

export interface Asset {
  id: string
  user_id: string
  type: AssetType
  name: string | null
  description: string | null
  file_url: string
  file_size: number | null
  mime_type: string | null
  width: number | null
  height: number | null
  duration: number | null
  thumbnail_url: string | null
  is_public: boolean
  storage_path: string | null
  metadata: Json
  created_at: string
  expires_at: string | null
}

export interface DigitalHuman {
  id: string
  user_id: string
  name: string
  type: DigitalHumanType
  avatar_url: string | null
  voice_id: string | null
  voice_settings: Json
  appearance_settings: Json
  sample_video_url: string | null
  is_public: boolean
  status: DigitalHumanStatus
  created_at: string
  updated_at: string
}

export interface VideoTask {
  id: string
  user_id: string
  task_type: VideoTaskType
  model: AIModel
  channel: GenerationChannel
  status: TaskStatus
  input_params: Json
  output_urls: string[] | null
  thumbnail_urls: string[] | null
  credits_cost: number
  progress: number
  error_code: string | null
  error_message: string | null
  external_task_id: string | null
  created_at: string
  started_at: string | null
  completed_at: string | null
  metadata: Json
}

export interface TikTokAccount {
  id: string
  user_id: string
  tiktok_user_id: string
  username: string | null
  display_name: string | null
  avatar_url: string | null
  access_token: string | null
  refresh_token: string | null
  token_expires_at: string | null
  region: string
  account_type: TikTokAccountType
  status: TikTokAccountStatus
  metadata: Json
  created_at: string
  updated_at: string
}

export interface Product {
  id: string
  user_id: string
  title: string
  description: string | null
  image_url: string | null
  product_url: string | null
  price: number | null
  currency: string
  tiktok_product_id: string | null
  category: string | null
  status: string
  metadata: Json
  created_at: string
  updated_at: string
}

export interface PublishTask {
  id: string
  user_id: string
  tiktok_account_id: string | null
  product_id: string | null
  video_asset_id: string | null
  video_title: string | null
  product_title: string | null
  pre_check: boolean
  scheduled_at: string | null
  status: PublishStatus
  tiktok_post_id: string | null
  tiktok_post_url: string | null
  error_code: string | null
  error_message: string | null
  created_at: string
  published_at: string | null
  metadata: Json
}

// ============================================
// Insert Types
// ============================================

export interface ProfileInsert {
  id: string
  phone: string
  email?: string | null
  username?: string | null
  avatar_url?: string | null
  plan_type?: PlanType
  is_verified?: boolean
  metadata?: Json
}

export interface VideoTaskInsert {
  user_id: string
  task_type: VideoTaskType
  model: AIModel
  channel?: GenerationChannel
  status?: TaskStatus
  input_params?: Json
  output_urls?: string[] | null
  thumbnail_urls?: string[] | null
  credits_cost?: number
  progress?: number
  error_code?: string | null
  error_message?: string | null
  external_task_id?: string | null
  metadata?: Json
}

export interface AssetInsert {
  user_id: string
  type: AssetType
  file_url: string
  name?: string | null
  description?: string | null
  file_size?: number | null
  mime_type?: string | null
  width?: number | null
  height?: number | null
  duration?: number | null
  thumbnail_url?: string | null
  is_public?: boolean
  storage_path?: string | null
  metadata?: Json
  expires_at?: string | null
}

// ============================================
// Update Types
// ============================================

export interface VideoTaskUpdate {
  status?: TaskStatus
  output_urls?: string[] | null
  thumbnail_urls?: string[] | null
  progress?: number
  error_code?: string | null
  error_message?: string | null
  external_task_id?: string | null
  started_at?: string | null
  completed_at?: string | null
  metadata?: Json
}

// ============================================
// API Types
// ============================================

export interface VideoTaskInputParams {
  prompt?: string
  product_image_url?: string
  product_name?: string
  product_description?: string
  reference_video_url?: string
  digital_human_id?: string
  language?: string
  aspect_ratio?: string
  duration?: number
  resolution?: string
  quantity?: number
  // 本轮新增（与后端契约对齐）
  channel?: GenerationChannel
  watermark?: boolean
  mode?: VideoMode
  duration_seconds?: number
  first_frame_url?: string
  last_frame_url?: string
  reference_image_urls?: string[]
  reference_images?: { role: 'reference_image'; url: string }[]
}

export interface CreateVideoTaskRequest {
  task_type: VideoTaskType
  model: AIModel
  input_params: VideoTaskInputParams
}

export interface TaskListResponse {
  data: VideoTask[]
  total: number
  page: number
  limit: number
}

export interface CreditInfo {
  balance: number
  total_earned: number
  total_used: number
  expires_at: string | null
}

// ============================================
// Database Schema Type
// ============================================

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: ProfileInsert
        Update: Partial<ProfileInsert>
      }
      credits: {
        Row: Credit
        Insert: {
          user_id: string
          balance?: number
          total_earned?: number
          total_used?: number
          expires_at?: string | null
        }
        Update: Partial<{
          balance: number
          total_earned: number
          total_used: number
          expires_at: string | null
        }>
      }
      credit_transactions: {
        Row: CreditTransaction
        Insert: {
          user_id: string
          amount: number
          balance_after: number
          type: CreditTransactionType
          description?: string | null
          related_task_id?: string | null
          related_order_id?: string | null
        }
        Update: Partial<CreditTransaction>
      }
      video_tasks: {
        Row: VideoTask
        Insert: VideoTaskInsert
        Update: VideoTaskUpdate
      }
      assets: {
        Row: Asset
        Insert: AssetInsert
        Update: Partial<AssetInsert>
      }
      digital_humans: {
        Row: DigitalHuman
        Insert: {
          user_id: string
          name: string
          type: DigitalHumanType
          avatar_url?: string | null
          voice_id?: string | null
          voice_settings?: Json
          appearance_settings?: Json
          sample_video_url?: string | null
          is_public?: boolean
          status?: DigitalHumanStatus
        }
        Update: Partial<DigitalHuman>
      }
      orders: {
        Row: Order
        Insert: {
          user_id: string
          plan_type: PlanType
          amount: number
          credits: number
          billing_cycle?: BillingCycle
          currency?: string
          payment_method?: string | null
          valid_from?: string | null
          valid_to?: string | null
          metadata?: Json
        }
        Update: Partial<Order>
      }
      balances: {
        Row: Balance
        Insert: {
          user_id: string
          available?: number
          frozen?: number
        }
        Update: Partial<Balance>
      }
      tiktok_accounts: {
        Row: TikTokAccount
        Insert: {
          user_id: string
          tiktok_user_id: string
          username?: string | null
          display_name?: string | null
          avatar_url?: string | null
          access_token?: string | null
          refresh_token?: string | null
          token_expires_at?: string | null
          region?: string
          account_type?: TikTokAccountType
          status?: TikTokAccountStatus
          metadata?: Json
        }
        Update: Partial<TikTokAccount>
      }
      products: {
        Row: Product
        Insert: {
          user_id: string
          title: string
          description?: string | null
          image_url?: string | null
          product_url?: string | null
          price?: number | null
          currency?: string
          tiktok_product_id?: string | null
          category?: string | null
          status?: string
          metadata?: Json
        }
        Update: Partial<Product>
      }
      publish_tasks: {
        Row: PublishTask
        Insert: {
          user_id: string
          tiktok_account_id?: string | null
          product_id?: string | null
          video_asset_id?: string | null
          video_title?: string | null
          product_title?: string | null
          pre_check?: boolean
          scheduled_at?: string | null
          status?: PublishStatus
          metadata?: Json
        }
        Update: Partial<PublishTask>
      }
    }
    Functions: {
      deduct_credits: {
        Args: {
          p_user_id: string
          p_amount: number
          p_task_id?: string | null
          p_description?: string | null
        }
        Returns: boolean
      }
      add_credits: {
        Args: {
          p_user_id: string
          p_amount: number
          p_type: CreditTransactionType
          p_order_id?: string | null
          p_description?: string | null
        }
        Returns: boolean
      }
      check_credits_balance: {
        Args: {
          p_user_id: string
          p_required_amount: number
        }
        Returns: boolean
      }
    }
  }
}
