create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  posts_count integer not null default 0,
  role text not null default 'user' check (role in ('user', 'admin')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  image_url text,
  hashtags jsonb,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  platform text not null check (platform in ('linkedin', 'instagram', 'facebook')),
  username text not null,
  access_token text not null default '',
  metadata jsonb,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.scheduled_posts (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  account_id uuid not null references public.social_accounts(id) on delete cascade,
  schedule_time timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'posted', 'failed')),
  platform_specific_data jsonb,
  posted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.post_analytics (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  platform text not null check (platform in ('linkedin', 'instagram', 'facebook')),
  likes integer not null default 0,
  comments integer not null default 0,
  shares integer not null default 0,
  reach integer not null default 0,
  impressions integer not null default 0,
  clicks integer not null default 0,
  saves integer not null default 0,
  engagement_rate numeric(6,2) not null default 0,
  collected_at timestamptz not null default now(),
  raw_data jsonb
);

create index if not exists idx_posts_user_id on public.posts(user_id);
create index if not exists idx_posts_status on public.posts(status);
create index if not exists idx_scheduled_posts_post_id on public.scheduled_posts(post_id);
create index if not exists idx_scheduled_posts_account_id on public.scheduled_posts(account_id);
create index if not exists idx_post_analytics_post_id on public.post_analytics(post_id);
create index if not exists idx_post_analytics_platform on public.post_analytics(platform);

alter table public.users enable row level security;
alter table public.posts enable row level security;
alter table public.social_accounts enable row level security;
alter table public.scheduled_posts enable row level security;
alter table public.post_analytics enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists(
    select 1
    from public.users u
    where u.id = auth.uid() and u.is_admin = true
  );
$$;

drop policy if exists "Users can view own profile" on public.users;
create policy "Users can view own profile"
  on public.users for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists "Users can insert own profile" on public.users;
create policy "Users can insert own profile"
  on public.users for insert
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "Users can update own profile" on public.users;
create policy "Users can update own profile"
  on public.users for update
  using (id = auth.uid() or public.is_admin());

drop policy if exists "Users can view own posts" on public.posts;
create policy "Users can view own posts"
  on public.posts for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users can insert own posts" on public.posts;
create policy "Users can insert own posts"
  on public.posts for insert
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users can update own posts" on public.posts;
create policy "Users can update own posts"
  on public.posts for update
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users can delete own posts" on public.posts;
create policy "Users can delete own posts"
  on public.posts for delete
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users can view own social accounts" on public.social_accounts;
create policy "Users can view own social accounts"
  on public.social_accounts for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users can insert own social accounts" on public.social_accounts;
create policy "Users can insert own social accounts"
  on public.social_accounts for insert
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users can update own social accounts" on public.social_accounts;
create policy "Users can update own social accounts"
  on public.social_accounts for update
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users can delete own social accounts" on public.social_accounts;
create policy "Users can delete own social accounts"
  on public.social_accounts for delete
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users can view own scheduled posts" on public.scheduled_posts;
create policy "Users can view own scheduled posts"
  on public.scheduled_posts for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.posts p
      where p.id = scheduled_posts.post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own scheduled posts" on public.scheduled_posts;
create policy "Users can insert own scheduled posts"
  on public.scheduled_posts for insert
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.posts p
      where p.id = scheduled_posts.post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own scheduled posts" on public.scheduled_posts;
create policy "Users can update own scheduled posts"
  on public.scheduled_posts for update
  using (
    public.is_admin()
    or exists (
      select 1
      from public.posts p
      where p.id = scheduled_posts.post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own scheduled posts" on public.scheduled_posts;
create policy "Users can delete own scheduled posts"
  on public.scheduled_posts for delete
  using (
    public.is_admin()
    or exists (
      select 1
      from public.posts p
      where p.id = scheduled_posts.post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can view own post analytics" on public.post_analytics;
create policy "Users can view own post analytics"
  on public.post_analytics for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.posts p
      where p.id = post_analytics.post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own post analytics" on public.post_analytics;
create policy "Users can insert own post analytics"
  on public.post_analytics for insert
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.posts p
      where p.id = post_analytics.post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own post analytics" on public.post_analytics;
create policy "Users can update own post analytics"
  on public.post_analytics for update
  using (
    public.is_admin()
    or exists (
      select 1
      from public.posts p
      where p.id = post_analytics.post_id and p.user_id = auth.uid()
    )
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, name, plan, posts_count, role, is_admin)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    'free',
    0,
    'user',
    false
  )
  on conflict (id) do update
    set email = excluded.email,
        name = excluded.name,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.users (id, email, name, plan, posts_count, role, is_admin)
select
  au.id,
  au.email,
  coalesce(au.raw_user_meta_data->>'name', split_part(au.email, '@', 1)),
  'free',
  0,
  case when au.email = 'adrianolengruber@hotmail.com' then 'admin' else 'user' end,
  case when au.email = 'adrianolengruber@hotmail.com' then true else false end
from auth.users au
where au.email is not null
on conflict (id) do update
set email = excluded.email,
    name = excluded.name,
    role = excluded.role,
    is_admin = excluded.is_admin,
    updated_at = now();
