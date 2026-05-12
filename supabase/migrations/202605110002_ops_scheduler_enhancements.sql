alter table if exists public.scheduled_posts
  add column if not exists attempt_count integer not null default 0,
  add column if not exists max_attempts integer not null default 3,
  add column if not exists last_error text,
  add column if not exists last_attempt_at timestamptz,
  add column if not exists locked_at timestamptz,
  add column if not exists processed_by text;

alter table if exists public.scheduled_posts
  drop constraint if exists scheduled_posts_status_check;

alter table if exists public.scheduled_posts
  add constraint scheduled_posts_status_check
  check (status in ('pending', 'processing', 'posted', 'failed'));

create table if not exists public.publication_events (
  id uuid primary key default gen_random_uuid(),
  scheduled_post_id uuid not null references public.scheduled_posts(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  platform text not null check (platform in ('linkedin', 'instagram', 'facebook')),
  event_type text not null check (event_type in ('queued', 'processing', 'posted', 'retry', 'failed')),
  message text,
  payload jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_publication_events_scheduled_post_id on public.publication_events(scheduled_post_id);
create index if not exists idx_publication_events_created_at on public.publication_events(created_at desc);

alter table public.publication_events enable row level security;

drop policy if exists "Users can view own publication events" on public.publication_events;
create policy "Users can view own publication events"
  on public.publication_events for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.posts p
      where p.id = publication_events.post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own publication events" on public.publication_events;
create policy "Users can insert own publication events"
  on public.publication_events for insert
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.posts p
      where p.id = publication_events.post_id and p.user_id = auth.uid()
    )
  );
