-- Cleanup auth schema: remove all users and sessions (DANGEROUS)
-- Use only in development. This will invalidate all accounts.

begin;

-- Delete sessions first to avoid FK issues
delete from auth.sessions where true;

-- Delete all users
delete from auth.users where true;

commit;