-- supabase/migrations/20261228100000_click_log_admin.sql
--
-- A fifth click verdict, 'admin': a person's click from a browser signed in to
-- our admin (lib/click-guard.ts markOwnClick). Our own checks still reach the
-- store, but the log keeps them apart, so the visitor numbers match what the
-- networks count (24.12: ~27 own test clicks were logged as visitors).
-- click_log_summary() needs no change: it groups by verdict, and the dashboard
-- tile (lib/click-summary.ts) counts 'admin' separately.

begin;

alter table public.click_log
  drop constraint if exists click_log_verdict_check;

alter table public.click_log
  add constraint click_log_verdict_check
  check (verdict in ('human', 'bot', 'not-from-page', 'no-fetch-site', 'admin'));

commit;
