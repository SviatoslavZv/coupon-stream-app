-- C4.0: the day change. Public pages are cached for a long time and rebuilt
-- only when something on them changes. Between saves, the one thing that
-- changes a page is the calendar: a coupon expires (it moves to "Recently
-- expired"), a coupon reaches its start date (it appears), or an expired
-- coupon passes its retention period (it is deleted).
--
-- public.roll_day() does all of it in one transaction, right after midnight UTC
-- (the Vercel cron /api/cron/day-change): it deletes the old expired coupons
-- and returns the pages that the day touched, so the cron rebuilds only those.
-- It replaces the nightly pg_cron job cleanup-old-expired-coupons.
begin;

-- One row per run: the window of the next run starts where this one ended,
-- so a missed night (Hobby crons are best-effort) is covered by the next one.
-- In the private schema: the API does not expose it.
create table if not exists private.day_change_runs (
  run_date date primary key,
  ran_at timestamptz not null default now(),
  pages integer not null,
  deleted integer not null
);

-- A second lock: the private schema is not exposed by the API anyway
alter table private.day_change_runs enable row level security;

create or replace function public.roll_day()
returns table (kind text, key text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Expired coupons stay on the store page this many days, then they are deleted
  retention_days constant integer := 60;
  -- A run never looks further back than this: older changes are covered by
  -- the pages' own lifetime (a week, app/(site)/layout.tsx)
  max_window_days constant integer := 7;
  today date := (now() at time zone 'utc')::date;
  last_run date;
  since date;
  deleted_count integer;
  page_count integer;
begin
  select max(r.run_date) into last_run from private.day_change_runs r;

  -- The first day not yet handled: the day after the last run, at most a week back.
  -- A second run on the same day handles today again (harmless, nothing is lost).
  since := greatest(
    least(coalesce(last_run + 1, today), today),
    today - max_window_days
  );

  create temporary table touched on commit drop as
  select c.store_id, c.category, c.brand
  from public.coupons c
  where
    -- Expired since the last run: live up to the day before its expiry date
    (c.expires_at >= since - 1 and c.expires_at < today)
    -- Started since the last run
    or (c.starts_at >= since and c.starts_at <= today)
    -- Past the retention period: deleted below
    or c.expires_at < today - retention_days;

  delete from public.coupons c
  where c.expires_at < today - retention_days;
  get diagnostics deleted_count = row_count;

  return query
  select distinct 'store'::text, s.slug
  from touched t
  join public.stores s on s.id = t.store_id
  union
  select distinct 'category'::text, lower(t.category)
  from touched t
  where t.category is not null
  union
  select distinct 'brand'::text, b.slug
  from touched t
  join public.brands b on b.label = t.brand;

  get diagnostics page_count = row_count;

  insert into private.day_change_runs (run_date, pages, deleted)
  values (today, page_count, deleted_count)
  on conflict (run_date) do update
    set ran_at = now(),
        pages = excluded.pages,
        deleted = excluded.deleted;
end;
$$;

-- Only the server (service_role key) may run it: it deletes rows
revoke execute on function public.roll_day() from public, anon, authenticated;
grant execute on function public.roll_day() to service_role;

-- The old nightly cleanup is now part of roll_day()
select cron.unschedule(j.jobid)
from cron.job j
where j.jobname = 'cleanup-old-expired-coupons';

drop function if exists public.delete_old_expired_coupons();

commit;
