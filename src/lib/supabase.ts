import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

const isValidUrl = (url: string) => {
  // Bloqueia apenas a URL quebrada usada anteriormente durante o incidente.
  if (url.includes('pfzaqurqyhplqavndwkg')) return false
  return /^https?:\/\/.+/.test(url)
}

export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey && isValidUrl(supabaseUrl))

if (!isSupabaseConfigured) {
  console.warn('Supabase não configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY')
}

export const supabase = isSupabaseConfigured ? createClient<Database>(supabaseUrl, supabaseAnonKey) : null

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          name: string
          plan: 'free' | 'pro'
          posts_count: number
          created_at: string
          updated_at: string
          role: 'user' | 'admin'
          is_admin: boolean
        }
        Insert: {
          id?: string
          email: string
          name: string
          plan?: 'free' | 'pro'
          posts_count?: number
          created_at?: string
          updated_at?: string
          role?: 'user' | 'admin'
          is_admin?: boolean
        }
        Update: {
          id?: string
          email?: string
          name?: string
          plan?: 'free' | 'pro'
          posts_count?: number
          created_at?: string
          updated_at?: string
          role?: 'user' | 'admin'
          is_admin?: boolean
        }
      }
      posts: {
        Row: {
          id: string
          user_id: string
          content: string
          image_url: string | null
          hashtags: Json | null
          status: 'draft' | 'scheduled' | 'published' | 'failed'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          content: string
          image_url?: string | null
          hashtags?: Json | null
          status?: 'draft' | 'scheduled' | 'published' | 'failed'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          content?: string
          image_url?: string | null
          hashtags?: Json | null
          status?: 'draft' | 'scheduled' | 'published' | 'failed'
          created_at?: string
          updated_at?: string
        }
      }
      social_accounts: {
        Row: {
          id: string
          user_id: string
          platform: 'linkedin' | 'instagram' | 'facebook'
          username: string
          access_token: string
          refresh_token: string | null
          token_expires_at: string | null
          external_account_id: string | null
          auth_provider: 'manual' | 'oauth-linkedin' | 'oauth-meta'
          connector_status: 'simulated' | 'env-ready' | 'pending' | 'connected' | 'error'
          last_sync_at: string | null
          last_connector_error: string | null
          metadata: Json | null
          connected_at: string
          updated_at: string
        }
        Insert: {
          id?: string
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
          metadata?: Json | null
          connected_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          platform?: 'linkedin' | 'instagram' | 'facebook'
          username?: string
          access_token?: string
          refresh_token?: string | null
          token_expires_at?: string | null
          external_account_id?: string | null
          auth_provider?: 'manual' | 'oauth-linkedin' | 'oauth-meta'
          connector_status?: 'simulated' | 'env-ready' | 'pending' | 'connected' | 'error'
          last_sync_at?: string | null
          last_connector_error?: string | null
          metadata?: Json | null
          connected_at?: string
          updated_at?: string
        }
      }
      social_account_assets: {
        Row: {
          id: string
          account_id: string
          platform: 'linkedin' | 'instagram' | 'facebook'
          remote_asset_id: string
          asset_type: 'member' | 'company_page' | 'facebook_page' | 'instagram_business'
          name: string
          is_default: boolean
          metadata: Json | null
          last_synced_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          account_id: string
          platform: 'linkedin' | 'instagram' | 'facebook'
          remote_asset_id: string
          asset_type: 'member' | 'company_page' | 'facebook_page' | 'instagram_business'
          name: string
          is_default?: boolean
          metadata?: Json | null
          last_synced_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          platform?: 'linkedin' | 'instagram' | 'facebook'
          remote_asset_id?: string
          asset_type?: 'member' | 'company_page' | 'facebook_page' | 'instagram_business'
          name?: string
          is_default?: boolean
          metadata?: Json | null
          last_synced_at?: string
          created_at?: string
          updated_at?: string
        }
      }
      scheduled_posts: {
        Row: {
          id: string
          post_id: string
          account_id: string
          schedule_time: string
          status: 'pending' | 'processing' | 'posted' | 'failed'
          platform_specific_data: Json | null
          posted_at: string | null
          created_at: string
          attempt_count: number
          max_attempts: number
          last_error: string | null
          last_attempt_at: string | null
          locked_at: string | null
          processed_by: string | null
        }
        Insert: {
          id?: string
          post_id: string
          account_id: string
          schedule_time: string
          status?: 'pending' | 'processing' | 'posted' | 'failed'
          platform_specific_data?: Json | null
          posted_at?: string | null
          created_at?: string
          attempt_count?: number
          max_attempts?: number
          last_error?: string | null
          last_attempt_at?: string | null
          locked_at?: string | null
          processed_by?: string | null
        }
        Update: {
          id?: string
          post_id?: string
          account_id?: string
          schedule_time?: string
          status?: 'pending' | 'processing' | 'posted' | 'failed'
          platform_specific_data?: Json | null
          posted_at?: string | null
          created_at?: string
          attempt_count?: number
          max_attempts?: number
          last_error?: string | null
          last_attempt_at?: string | null
          locked_at?: string | null
          processed_by?: string | null
        }
      }
      post_analytics: {
        Row: {
          id: string
          post_id: string
          platform: 'linkedin' | 'instagram' | 'facebook'
          likes: number
          comments: number
          shares: number
          reach: number
          impressions: number
          clicks: number
          saves: number
          engagement_rate: number
          collected_at: string
          raw_data: Json | null
        }
        Insert: {
          id?: string
          post_id: string
          platform: 'linkedin' | 'instagram' | 'facebook'
          likes?: number
          comments?: number
          shares?: number
          reach?: number
          impressions?: number
          clicks?: number
          saves?: number
          engagement_rate?: number
          collected_at?: string
          raw_data?: Json | null
        }
        Update: {
          id?: string
          post_id?: string
          platform?: 'linkedin' | 'instagram' | 'facebook'
          likes?: number
          comments?: number
          shares?: number
          reach?: number
          impressions?: number
          clicks?: number
          saves?: number
          engagement_rate?: number
          collected_at?: string
          raw_data?: Json | null
        }
      }
      publication_events: {
        Row: {
          id: string
          scheduled_post_id: string
          post_id: string
          platform: 'linkedin' | 'instagram' | 'facebook'
          event_type: 'queued' | 'processing' | 'posted' | 'retry' | 'failed'
          message: string | null
          payload: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          scheduled_post_id: string
          post_id: string
          platform: 'linkedin' | 'instagram' | 'facebook'
          event_type: 'queued' | 'processing' | 'posted' | 'retry' | 'failed'
          message?: string | null
          payload?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          scheduled_post_id?: string
          post_id?: string
          platform?: 'linkedin' | 'instagram' | 'facebook'
          event_type?: 'queued' | 'processing' | 'posted' | 'retry' | 'failed'
          message?: string | null
          payload?: Json | null
          created_at?: string
        }
      }
    }
  }
}

export type Tables = Database['public']['Tables']
export type User = Tables['users']['Row']
export type Post = Tables['posts']['Row']
export type SocialAccount = Tables['social_accounts']['Row']
export type SocialAccountAsset = Tables['social_account_assets']['Row']
export type ScheduledPost = Tables['scheduled_posts']['Row']
export type PostAnalytics = Tables['post_analytics']['Row']
export type PublicationEvent = Tables['publication_events']['Row']

// Expor Supabase para inspeção/uso no console do navegador
try {
  if (typeof window !== 'undefined') {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    window.supabase = supabase
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    window.__supabaseEnv = { url: supabaseUrl, anonKeyPreview: supabaseAnonKey ? supabaseAnonKey.substring(0, 6) + '...' : '' }
  }
} catch {}
