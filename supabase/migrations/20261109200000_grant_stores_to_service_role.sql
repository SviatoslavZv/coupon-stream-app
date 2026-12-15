-- supabase/migrations/20261109200000_grant_stores_to_service_role.sql
-- The cron recheck (secret key, role service_role) reads stores to find the Amazon store.

begin;

grant select on public.stores to service_role;

commit;