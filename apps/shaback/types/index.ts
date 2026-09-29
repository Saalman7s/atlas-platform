// User Types
export interface User {
  id: string;
  phone: string;
  full_name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  avatar_url?: string;
  is_active: boolean;
  is_admin?: boolean;
  created_at: string;
  onboarding_completed_at?: string | null;
}

// Auth Types
export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
  is_new_user: boolean;
}

export interface SendOTPRequest {
  phone: string;
  channel?: 'sms' | 'bale';
}

export interface VerifyOTPRequest {
  phone: string;
  otp: string;
  channel?: 'sms' | 'bale';
}

export interface PasswordLoginRequest {
  phone: string;
  password: string;
}

// Workspace Types
export type WorkspaceType = 'personal' | 'team' | 'organization';

export interface Workspace {
  id: string;
  name: string;
  type: WorkspaceType;
  slug: string;
  owner_id: string;
  description?: string | null;
  logo_url?: string | null;
  subscription_plan_id?: string | null;
  created_at: string;
  updated_at: string;
  members_count?: number;
  channels_count?: number;
  posts_count?: number;
  subscription_status?: string | null;
  subscription_billing_cycle?: 'monthly' | 'yearly' | null;
  subscription_started_at?: string | null;
  subscription_expires_at?: string | null;
  subscription_next_billing_date?: string | null;
  subscription_payment_method?: string | null;
}

export type WorkspaceRole = 'owner' | 'admin' | 'member';

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  permissions?: string[] | null;
  joined_at: string;
  user_phone?: string | null;
  user_name?: string | null;
  user_avatar_url?: string | null;
}

export interface Team {
  id: string;
  workspace_id: string;
  name: string;
  created_at: string;
  members_count: number;
}

export interface MessageResponse {
  message: string;
  success: boolean;
}

export interface BillingPaymentTransaction {
  id: string;
  invoice_number: string;
  authority?: string | null;
  gateway: string;
  status: string;
  billing_cycle?: 'monthly' | 'yearly' | null;
  amount: number;
  currency: string;
  description?: string | null;
  failure_reason?: string | null;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
  plan_id?: string | null;
}

export interface WalletBalance {
  balance: number;
  currency: string;
}

export type WalletTransactionType = 'credit' | 'debit';

export type WalletTransactionSource =
  | 'zibal_topup'
  | 'message_usage'
  | 'subscription'
  | 'refund'
  | 'bonus'
  | 'referral'
  | 'ai_usage';

export type WalletTransactionStatus = 'pending' | 'completed' | 'failed';

export interface WalletTransaction {
  id: string;
  type: WalletTransactionType;
  amount: number;
  source_type: WalletTransactionSource;
  source_id?: string | null;
  status: WalletTransactionStatus;
  description?: string | null;
  created_at: string;
  completed_at?: string | null;
}

export interface WalletTopupResponse {
  success: boolean;
  authority: string;
  payment_url: string;
  amount: number;
}

export interface BillingPaymentMethod {
  key: string;
  title: string;
  description: string;
  icon_light?: string | null;
  icon_dark?: string | null;
  active: boolean;
  available: boolean;
  coming_soon: boolean;
}

export interface BillingMonthlySummaryItem {
  month: string;
  success_amount: number;
  transaction_count: number;
}

export interface BillingSummary {
  currency: string;
  total_transactions: number;
  success_count: number;
  failed_count: number;
  pending_count: number;
  success_amount_total: number;
  failed_amount_total: number;
  pending_amount_total: number;
  this_month_success_amount: number;
  last_payment_at?: string | null;
  monthly: BillingMonthlySummaryItem[];
}

// Channel Types
export type ChannelPlatform =
  | 'EITAA'
  | 'BALE'
  | 'RUBIKA'
  | 'SOROUSH'
  | 'IGAP'
  | 'GAP'
  | 'APARAT'
  | 'TELEGRAM'
  | 'WORDPRESS';

export type ChannelStatus = 'ACTIVE' | 'DISCONNECTED' | 'ERROR';

export interface Channel {
  id: string;
  workspace_id: string;
  platform: ChannelPlatform;
  channel_name: string;
  channel_username?: string | null;
  channel_id: string;
  logo_url?: string | null;
  status: ChannelStatus;
  is_active: boolean;
  webhook_enabled: boolean;
  connected_at: string;
  last_sync_at?: string | null;
  platform_metadata?: Record<string, unknown> | null;
}

export interface ChannelStatsSummary {
  channel_id: string;
  platform: ChannelPlatform;
  channel_name: string;
  post_count: number;
  total_views: number;
}

export interface WorkspaceStatsSummary {
  total_views: number;
  total_posts_published: number;
  channels: ChannelStatsSummary[];
}

// Post Types
export type PostStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHING' | 'PUBLISHED' | 'FAILED' | 'CANCELLED' | 'PAUSED' | 'DELETED';

export interface Post {
  id: string;
  workspace_id: string;
  title?: string;
  content: string;
  media_urls?: string[];
  status: PostStatus;
  scheduled_at?: string | null;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
  created_by_user_id: string;
  parent_post_id?: string | null;
  thread_order?: string | null;
  comment_link_id?: string | null;
}

// Channel-specific info for a post
export interface PostChannelInfo {
  id: string;
  channel_id: string;
  channel_name?: string;
  platform: ChannelPlatform;
  status: PostStatus;
  platform_post_id?: string | null;
  pin: boolean;
  view_to_delete?: number | null;
  error_message?: string | null;
  published_at?: string | null;
}

// Detailed post response
export interface PostDetailResponse extends Post {
  post_channels: PostChannelInfo[];
  hashtags?: Array<{ id: string; tag: string; usage_count: number }>;
  categories?: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  creator_name?: string;
  creator_phone?: string;
  total_channels: number;
  published_channels: number;
  failed_channels: number;
  deleted_channels: number;
  views_count: number;
  likes_count: number;
  comments_count: number;
}

// Per-channel options when creating/updating posts
export interface PostChannelOption {
  channel_id: string;
  pin?: boolean;
  view_to_delete?: number | null;
}

// API Error Types
export interface APIError {
  detail: string;
  status_code?: number;
}

// Subscription Types
export interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  workspace_type: WorkspaceType;
  tier: 'free' | 'basic' | 'growth' | 'pro';
  price_monthly: number;
  price_yearly: number;
  max_users: number;
  max_channels: number;
  max_scheduled_posts: number;
  max_file_size?: number;
  max_total_upload_per_post?: number;
  max_avatar_size?: number;
  max_logo_size?: number;
  max_channel_image_size?: number;
  features?: Record<string, unknown> | null;
  is_active: boolean;
  yearly_enabled: boolean;
  archived_at?: string | null;
  created_at: string;
}

// Role & Permission Types
export interface Permission {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  is_active: boolean;
  archived_at?: string | null;
  created_at: string;
}

export interface Role {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  is_system: boolean;
  is_active: boolean;
  archived_at?: string | null;
  created_at: string;
  permissions?: Permission[];
}

export interface UserRoleResponse {
  id: string;
  phone: string;
  full_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
  roles: Role[];
  plans?: UserPlanSummary[] | null;
}

export interface UserPlanSummary {
  workspace_id: string;
  workspace_name: string;
  plan_id?: string | null;
  plan_name?: string | null;
  plan_slug?: string | null;
  subscription_status?: string | null;
}

export type NotificationType =
  | 'POST_PUBLISHED'
  | 'POST_FAILED'
  | 'SCHEDULED_POST_REMINDER'
  | 'CHANNEL_DISCONNECTED'
  | 'CHANNEL_RECONNECTED'
  | 'MEMBER_INVITED'
  | 'MEMBER_JOINED'
  | 'MEMBER_ROLE_CHANGED'
  | 'MEMBER_POST_PUBLISHED'
  | 'SUBSCRIPTION_EXPIRING'
  | 'PAYMENT_SUCCEEDED'
  | 'PAYMENT_FAILED'
  | 'SYSTEM_ANNOUNCEMENT';

export interface AppNotification {
  id: string;
  user_id: string;
  workspace_id?: string | null;
  type: NotificationType;
  title: string;
  body?: string | null;
  link?: string | null;
  meta?: Record<string, unknown> | null;
  read_at?: string | null;
  archived_at?: string | null;
  created_at: string;
}

export type NotificationFilter = 'all' | 'unread' | 'team';

export type NotificationCategory =
  | 'POST_PUBLISH'
  | 'SCHEDULE_REMINDER'
  | 'BILLING'
  | 'ERRORS'
  | 'WORKSPACE_INVITE'
  | 'TEAM_CHANGES'
  | 'REVIEW'
  | 'REPORTS';

export type NotificationChannel = 'IN_APP' | 'EITAA';

export interface NotificationPreferenceItem {
  category: NotificationCategory;
  in_app_enabled: boolean;
  eitaa_enabled: boolean;
  differs_from_in_app: boolean;
}

export interface NotificationPreferences {
  eitaa_available: boolean;
  eitaa_master_enabled: boolean;
  items: NotificationPreferenceItem[];
}
