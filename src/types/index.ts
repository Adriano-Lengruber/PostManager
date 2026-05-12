export interface User {
  id: string
  email: string
  name: string
  plan: 'free' | 'pro'
  posts_count: number
  created_at: string
  updated_at: string
  role?: 'user' | 'admin'
  is_admin?: boolean
}

export interface Post {
  id: string
  user_id: string
  content: string
  image_url: string | null
  hashtags: string[] | null
  status: 'draft' | 'scheduled' | 'published' | 'failed'
  created_at: string
  updated_at: string
}

export interface SocialAccount {
  id: string
  user_id: string
  platform: 'linkedin' | 'instagram' | 'facebook'
  username: string
  access_token: string
  refresh_token?: string | null
  token_expires_at?: string | null
  external_account_id?: string | null
  auth_provider?: 'manual' | 'oauth-linkedin' | 'oauth-meta'
  connector_status?: 'simulated' | 'env-ready' | 'pending' | 'connected' | 'error'
  last_sync_at?: string | null
  last_connector_error?: string | null
  metadata: Record<string, any> | null
  connected_at: string
  updated_at: string
}

export interface SocialAccountAsset {
  id: string
  account_id: string
  platform: 'linkedin' | 'instagram' | 'facebook'
  remote_asset_id: string
  asset_type: 'member' | 'company_page' | 'facebook_page' | 'instagram_business'
  name: string
  is_default: boolean
  metadata: Record<string, any> | null
  last_synced_at: string
  created_at: string
  updated_at: string
}

export interface ScheduledPost {
  id: string
  post_id: string
  account_id: string
  schedule_time: string
  status: 'pending' | 'processing' | 'posted' | 'failed'
  platform_specific_data: Record<string, any> | null
  posted_at: string | null
  created_at: string
  attempt_count?: number
  max_attempts?: number
  last_error?: string | null
  last_attempt_at?: string | null
  locked_at?: string | null
  processed_by?: string | null
}

export interface ContentGenerationRequest {
  prompt: string
  tone: 'professional' | 'casual' | 'inspirational' | 'educational'
  platform: 'linkedin' | 'instagram' | 'both'
  max_length: number
}

export interface ContentGenerationResponse {
  content: string
  hashtags: string[]
  suggested_image_prompt: string
}

export interface PostAnalytics {
  id: string
  post_id: string
  likes: number
  shares: number
  comments: number
  reach: number
  raw_data: Record<string, any>
  collected_at: string
}
