alter table if exists public.social_accounts
  add column if not exists refresh_token text,
  add column if not exists token_expires_at timestamptz,
  add column if not exists external_account_id text,
  add column if not exists auth_provider text not null default 'manual',
  add column if not exists connector_status text not null default 'simulated',
  add column if not exists last_sync_at timestamptz,
  add column if not exists last_connector_error text;

alter table if exists public.social_accounts
  drop constraint if exists social_accounts_auth_provider_check;

alter table if exists public.social_accounts
  add constraint social_accounts_auth_provider_check
  check (auth_provider in ('manual', 'oauth-linkedin', 'oauth-meta'));

alter table if exists public.social_accounts
  drop constraint if exists social_accounts_connector_status_check;

alter table if exists public.social_accounts
  add constraint social_accounts_connector_status_check
  check (connector_status in ('simulated', 'env-ready', 'pending', 'connected', 'error'));
