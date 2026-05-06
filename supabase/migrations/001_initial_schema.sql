-- WorkProof AI — Initial Schema
-- Run this in your Supabase SQL editor or via `supabase db push`

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- BUSINESS PROFILES
-- ============================================================
create table public.business_profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  business_name text not null,
  owner_name text not null,
  trade_types text[] not null default '{}',
  location text not null,
  tagline text,
  target_audience text not null default 'Homeowners',
  tone text not null default 'Professional',
  phone text,
  website text,
  include_phone boolean not null default false,
  include_website boolean not null default false,
  include_cta boolean not null default true,
  preferred_hashtags text[] not null default '{}',
  bundle_social_profile_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.business_profiles enable row level security;

create policy "Users can manage own profile"
  on public.business_profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- JOBS
-- ============================================================
create table public.jobs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_type text not null,
  location text not null,
  description text not null,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  scheduled_for timestamptz
);

alter table public.jobs enable row level security;

create policy "Users can manage own jobs"
  on public.jobs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index jobs_user_id_idx on public.jobs(user_id);
create index jobs_created_at_idx on public.jobs(created_at desc);

-- ============================================================
-- JOB PHOTOS
-- ============================================================
create table public.job_photos (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  type text not null check (type in ('before', 'after')),
  storage_url text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.job_photos enable row level security;

create policy "Users can manage photos for own jobs"
  on public.job_photos
  for all
  using (exists (select 1 from public.jobs where jobs.id = job_photos.job_id and jobs.user_id = auth.uid()))
  with check (exists (select 1 from public.jobs where jobs.id = job_photos.job_id and jobs.user_id = auth.uid()));

create index job_photos_job_id_idx on public.job_photos(job_id);

-- ============================================================
-- POSTS
-- ============================================================
create table public.posts (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  post_body text not null,
  hashtags text[] not null default '{}',
  platforms text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'failed')),
  scheduled_for timestamptz,
  published_at timestamptz,
  bundle_social_post_id text,
  analytics_fetched boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.posts enable row level security;

create policy "Users can manage own posts"
  on public.posts
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index posts_user_id_idx on public.posts(user_id);
create index posts_analytics_sync_idx on public.posts(status, published_at, analytics_fetched)
  where status = 'published' and analytics_fetched = false;

-- ============================================================
-- POST ANALYTICS
-- ============================================================
create table public.post_analytics (
  id uuid primary key default uuid_generate_v4(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null,
  impressions integer not null default 0,
  impressions_unique integer not null default 0,
  views integer not null default 0,
  likes integer not null default 0,
  comments integer not null default 0,
  shares integer not null default 0,
  saves integer not null default 0,
  fetched_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.post_analytics enable row level security;

create policy "Users can view own post analytics"
  on public.post_analytics
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index post_analytics_user_id_idx on public.post_analytics(user_id);
create index post_analytics_post_id_idx on public.post_analytics(post_id);

-- ============================================================
-- ACCOUNT ANALYTICS
-- ============================================================
create table public.account_analytics (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null,
  followers integer not null default 0,
  total_impressions integer not null default 0,
  total_likes integer not null default 0,
  total_comments integer not null default 0,
  post_count integer not null default 0,
  recorded_at timestamptz not null default now()
);

alter table public.account_analytics enable row level security;

create policy "Users can view own account analytics"
  on public.account_analytics
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- AI INSIGHTS
-- ============================================================
create table public.ai_insights (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  insights_text text not null,
  generated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.ai_insights enable row level security;

create policy "Users can manage own insights"
  on public.ai_insights
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- SUBSCRIPTIONS
-- ============================================================
create table public.subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  plan text not null default 'free_trial' check (plan in ('free_trial', 'starter', 'pro', 'agency')),
  stripe_customer_id text,
  stripe_subscription_id text,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  posts_used_this_month integer not null default 0,
  status text not null default 'trialing' check (status in ('active', 'canceled', 'past_due', 'trialing')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create policy "Users can view own subscription"
  on public.subscriptions
  for select
  using (auth.uid() = user_id);

-- Service role manages subscriptions (via webhooks)
create index subscriptions_user_id_idx on public.subscriptions(user_id);
create index subscriptions_stripe_customer_idx on public.subscriptions(stripe_customer_id);

-- ============================================================
-- STORAGE BUCKET
-- ============================================================
-- Run in Supabase Storage settings or via API:
-- Create bucket: job_photos (public read)
-- insert into storage.buckets (id, name, public) values ('job_photos', 'job_photos', true);

-- Storage policy — authenticated users can upload to their own folder
-- create policy "Authenticated users can upload job photos"
--   on storage.objects for insert
--   with check (bucket_id = 'job_photos' and auth.uid()::text = (storage.foldername(name))[1]);

-- create policy "Public can view job photos"
--   on storage.objects for select
--   using (bucket_id = 'job_photos');

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_business_profiles_updated_at
  before update on public.business_profiles
  for each row execute function public.set_updated_at();

create trigger set_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ============================================================
-- RESET MONTHLY USAGE (run via Supabase cron or pg_cron)
-- ============================================================
-- Schedule this to run at midnight on the 1st of each month:
-- select cron.schedule('reset-monthly-usage', '0 0 1 * *', $$
--   update public.subscriptions set posts_used_this_month = 0;
-- $$);
