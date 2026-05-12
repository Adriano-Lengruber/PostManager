create table if not exists public.social_account_assets (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.social_accounts(id) on delete cascade,
  platform text not null check (platform in ('linkedin', 'instagram', 'facebook')),
  remote_asset_id text not null,
  asset_type text not null check (asset_type in ('member', 'company_page', 'facebook_page', 'instagram_business')),
  name text not null,
  is_default boolean not null default false,
  metadata jsonb,
  last_synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(account_id, remote_asset_id)
);

create index if not exists idx_social_account_assets_account_id on public.social_account_assets(account_id);
create index if not exists idx_social_account_assets_platform on public.social_account_assets(platform);

alter table public.social_account_assets enable row level security;

drop policy if exists "Users can view own social assets" on public.social_account_assets;
create policy "Users can view own social assets"
  on public.social_account_assets for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.social_accounts sa
      where sa.id = social_account_assets.account_id and sa.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own social assets" on public.social_account_assets;
create policy "Users can insert own social assets"
  on public.social_account_assets for insert
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.social_accounts sa
      where sa.id = social_account_assets.account_id and sa.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own social assets" on public.social_account_assets;
create policy "Users can update own social assets"
  on public.social_account_assets for update
  using (
    public.is_admin()
    or exists (
      select 1
      from public.social_accounts sa
      where sa.id = social_account_assets.account_id and sa.user_id = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.social_accounts sa
      where sa.id = social_account_assets.account_id and sa.user_id = auth.uid()
    )
  );
