-- supabase/migrations/20261224090000_click_log_no_fetch_site.sql
-- C0.8: a fourth click verdict. Clicks without Sec-Fetch-Site no longer count as
-- people (robots copied our Referer: click log 21–23.12); they are logged as
-- "no-fetch-site" and sent to the store's own site without an affiliate link
-- (lib/click-guard.ts). The check on click_log.verdict must allow the new value.
-- Rows already logged stay as they are.

begin;

-- Drop the old check on verdict whatever Postgres named it
do $$
declare
  old_check text;
begin
  for old_check in
    select conname from pg_constraint
    where conrelid = 'public.click_log'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%verdict%'
  loop
    execute format('alter table public.click_log drop constraint %I', old_check);
  end loop;
end
$$;

alter table public.click_log
  add constraint click_log_verdict_check
  check (verdict in ('human', 'bot', 'not-from-page', 'no-fetch-site'));

commit;
