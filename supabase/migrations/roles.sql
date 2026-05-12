-- Add role and admin columns to users
alter table if exists public.users
  add column if not exists role text not null default 'user' check (role in ('user','admin')),
  add column if not exists is_admin boolean not null default false;

-- Helper function to check if current auth user is admin
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists(
    select 1 from public.users u
    where u.id = auth.uid() and u.is_admin = true
  );
$$;

-- Update RLS policies to allow admins full access
-- USERS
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

-- POSTS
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

-- SOCIAL ACCOUNTS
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

-- SCHEDULED POSTS
drop policy if exists "Users can view own scheduled posts" on public.scheduled_posts;
create policy "Users can view own scheduled posts"
  on public.scheduled_posts for select
  using (
    public.is_admin() or
    exists (
      select 1 from public.posts p
      where p.id = scheduled_posts.post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own scheduled posts" on public.scheduled_posts;
create policy "Users can insert own scheduled posts"
  on public.scheduled_posts for insert
  with check (
    public.is_admin() or
    exists (
      select 1 from public.posts p
      where p.id = scheduled_posts.post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own scheduled posts" on public.scheduled_posts;
create policy "Users can update own scheduled posts"
  on public.scheduled_posts for update
  using (
    public.is_admin() or
    exists (
      select 1 from public.posts p
      where p.id = scheduled_posts.post_id and p.user_id = auth.uid()
    )
  );

-- Promote specific user to admin
update public.users
set role = 'admin', is_admin = true,
    updated_at = now()
where email = 'adrianolengruber@hotmail.com';