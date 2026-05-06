export type Plan = 'free_trial' | 'starter' | 'pro' | 'agency'
export type PostStatus = 'draft' | 'scheduled' | 'published' | 'failed'
export type JobStatus = 'draft' | 'scheduled' | 'published'
export type PhotoType = 'before' | 'after'
export type Platform = 'facebook' | 'instagram' | 'googlebusiness'
export type TargetAudience = 'Homeowners' | 'Commercial' | 'Both'
export type ToneOfVoice = 'Professional' | 'Casual & Friendly' | 'Larrikin/Aussie' | 'Family-Friendly'
export type TradeType =
  | 'Electrical'
  | 'Air Conditioning & Refrigeration'
  | 'Plumbing'
  | 'Carpentry'
  | 'Painting'
  | 'Tiling'
  | 'Landscaping'
  | 'General Building'
  | 'Other'

export interface BusinessProfile {
  id: string
  user_id: string
  business_name: string
  owner_name: string
  trade_types: TradeType[]
  location: string
  tagline: string | null
  target_audience: TargetAudience
  tone: ToneOfVoice
  phone: string | null
  website: string | null
  include_phone: boolean
  include_website: boolean
  include_cta: boolean
  preferred_hashtags: string[]
  bundle_social_profile_id: string | null
  created_at: string
  updated_at: string
}

export interface Job {
  id: string
  user_id: string
  job_type: string
  location: string
  description: string
  status: JobStatus
  created_at: string
  published_at: string | null
  scheduled_for: string | null
  job_photos?: JobPhoto[]
  posts?: Post[]
}

export interface JobPhoto {
  id: string
  job_id: string
  type: PhotoType
  storage_url: string
  order_index: number
  created_at: string
}

export interface Post {
  id: string
  job_id: string
  user_id: string
  post_body: string
  hashtags: string[]
  platforms: Platform[]
  status: PostStatus
  scheduled_for: string | null
  published_at: string | null
  bundle_social_post_id: string | null
  analytics_fetched: boolean
  created_at: string
  post_analytics?: PostAnalytic[]
}

export interface PostAnalytic {
  id: string
  post_id: string
  user_id: string
  platform: Platform
  impressions: number
  impressions_unique: number
  views: number
  likes: number
  comments: number
  shares: number
  saves: number
  fetched_at: string
  created_at: string
}

export interface AccountAnalytic {
  id: string
  user_id: string
  platform: Platform
  followers: number
  total_impressions: number
  total_likes: number
  total_comments: number
  post_count: number
  recorded_at: string
}

export interface AiInsight {
  id: string
  user_id: string
  insights_text: string
  generated_at: string
  created_at: string
}

export interface Subscription {
  id: string
  user_id: string
  plan: Plan
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  trial_ends_at: string | null
  current_period_end: string | null
  posts_used_this_month: number
  status: 'active' | 'canceled' | 'past_due' | 'trialing'
  created_at: string
  updated_at: string
}

export const PLAN_LIMITS: Record<Plan, { posts: number; scheduling: boolean; analytics: boolean; aiLearning: boolean; label: string; price: string }> = {
  free_trial: { posts: 5, scheduling: false, analytics: false, aiLearning: false, label: 'Free Trial', price: '$0' },
  starter: { posts: 20, scheduling: false, analytics: false, aiLearning: false, label: 'Starter', price: '$19.99/mo' },
  pro: { posts: 60, scheduling: true, analytics: true, aiLearning: true, label: 'Pro', price: '$49/mo' },
  agency: { posts: Infinity, scheduling: true, analytics: true, aiLearning: true, label: 'Agency', price: '$119/mo' },
}

export const TRADE_TYPES: TradeType[] = [
  'Electrical', 'Air Conditioning & Refrigeration', 'Plumbing',
  'Carpentry', 'Painting', 'Tiling', 'Landscaping', 'General Building', 'Other',
]

export const TONES: ToneOfVoice[] = ['Professional', 'Casual & Friendly', 'Larrikin/Aussie', 'Family-Friendly']
export const TARGET_AUDIENCES: TargetAudience[] = ['Homeowners', 'Commercial', 'Both']
export const PLATFORMS: Platform[] = ['facebook', 'instagram', 'googlebusiness']
