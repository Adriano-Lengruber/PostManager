-- Cleanup migration: truncate user data and related tables safely
-- NOTE: This does NOT drop schemas or policies, only data rows

begin;

-- Temporarily disable RLS for bulk cleanup
alter table public.scheduled_posts disable row level security;
alter table public.social_accounts disable row level security;
alter table public.posts disable row level security;
alter table public.users disable row level security;

-- Truncate in dependency order (children first)
truncate table public.scheduled_posts restart identity cascade;
truncate table public.social_accounts restart identity cascade;
truncate table public.posts restart identity cascade;
truncate table public.users restart identity cascade;

-- Re-enable RLS
alter table public.scheduled_posts enable row level security;
alter table public.social_accounts enable row level security;
alter table public.posts enable row level security;
alter table public.users enable row level security;

commit;