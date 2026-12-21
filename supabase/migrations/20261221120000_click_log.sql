-- supabase/migrations/20261221120000_click_log.sql
-- A short log of every request to /api/go: what lib/click-guard.ts decided and
-- a few facts to check the decision by. It answers "how many clicks are robots,
-- from where, and does the check ever stop a real person?" — the data for the
-- Bot Protection decision, which Vercel's one-hour logs on Hobby cannot give.
--
-- No IP address and no User-Agent: the decision does not need them, and a log
-- without them holds nothing personal. Rows older than 30 days are deleted
-- every night by pg_cron, the same scheduler as the expired-coupon cleanup.
--
-- Writes: only the server, with the secret key (service_role). Visitors (anon)
-- cannot read or write the table. Reads: only the admin, through RLS.

begin;

create table public.click_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  -- the <store> part of /api/go/<store>, as requested (robots try made-up ones)
  store_slug text not null check (char_length(store_slug) between 1 and 100),
  -- what was clicked: lib/click-target.ts ClickTarget kind
  kind text not null check (kind in ('coupon', 'link', 'banner')),
  -- lib/click-guard.ts ClickVerdict
  verdict text not null check (verdict in ('human', 'bot', 'not-from-page')),
  -- two letters from Vercel's x-vercel-ip-country; null on localhost
  country text check (country ~ '^[A-Z]{2}$'),
  device text not null check (device in ('mobile', 'desktop')),
  -- the Sec-Fetch-Site header as sent (same-origin, cross-site, none…), null if absent
  fetch_site text check (char_length(fetch_site) <= 20),
  has_referer boolean not null
);

-- The dashboard and the cleanup both look at recent rows by time
create index click_log_created_at_idx on public.click_log (created_at);

alter table public.click_log enable row level security;

revoke all on public.click_log from public, anon, authenticated, service_role;
grant insert on public.click_log to service_role;
grant select on public.click_log to authenticated;

create policy "Admin can read click_log"
  on public.click_log for select
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- The dashboard tile: counts for the last p_days days, grouped in the database,
-- so the page gets a few dozen numbers instead of every row.
-- security invoker: runs with the caller's rights, so RLS above lets only the admin see anything.
create or replace function public.click_log_summary(p_days integer default 7)
returns table (verdict text, kind text, country text, clicks bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select l.verdict, l.kind, l.country, count(*) as clicks
  from public.click_log l
  where l.created_at >= now() - make_interval(days => greatest(p_days, 1))
  group by l.verdict, l.kind, l.country;
$$;

revoke execute on function public.click_log_summary(integer) from public, anon;
grant execute on function public.click_log_summary(integer) to authenticated;

-- Nightly cleanup at 03:15 UTC (after the 03:00 expired-coupon job).
-- cron.schedule with a name replaces a job of the same name, so running this
-- migration twice does not create two jobs.
select cron.schedule(
  'cleanup-click-log',
  '15 3 * * *',
  $job$delete from public.click_log where created_at < now() - interval '30 days'$job$
);

commit;
