-- supabase/migrations/20261225100000_offer_summaries.sql
-- Package 2a: the database counts live offers, not JavaScript.
--
-- Until now the site loaded every coupon row (expired ones too) to count live
-- offers per store, category and brand. At tens of thousands of coupons that
-- is megabytes per page build. These functions send back one small row per
-- store, category or brand instead.
--
-- "Live", as everywhere on the site (lib/utils.ts isCouponLive): started
-- (starts_at empty or not after today) and not expired (expires_at today or
-- later), both by the UTC date.
--
-- last_modified, for the sitemap (lib/utils.ts couponChangedAt): the latest
-- edit (updated_at, or created_at if never edited) or start date of a coupon
-- that has started.
--
-- security invoker: each function sees exactly what the caller's RLS allows,
-- so visitors still never see a coupon before its start day.

begin;

-- One row per store: every store, with or without offers --------------------

create or replace function public.store_summaries()
returns table (
  id uuid,
  slug text,
  name text,
  logo_url text,
  offer_count integer,
  -- distinct discount labels of live offers: the site picks the best one
  -- (lib/discount-rank.ts) without loading the coupons
  live_labels text[],
  last_modified timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  with today as (select (now() at time zone 'utc')::date as d)
  select
    s.id,
    s.slug,
    s.name,
    s.logo_url,
    (count(c.id) filter (
      where (c.starts_at is null or c.starts_at <= t.d) and c.expires_at >= t.d
    ))::integer,
    coalesce(
      array_agg(distinct c.discount_label) filter (
        where (c.starts_at is null or c.starts_at <= t.d) and c.expires_at >= t.d
      ),
      '{}'
    ),
    -- the store page also changes when the store itself is edited
    greatest(
      coalesce(s.updated_at, s.created_at),
      max(coalesce(c.updated_at, c.created_at)),
      max(c.starts_at::timestamp at time zone 'utc') filter (where c.starts_at <= t.d)
    )
  from public.stores s
  cross join today t
  left join public.coupons c on c.store_id = s.id
  group by s.id, t.d;
$$;

-- One row per category with live offers ---------------------------------------

create or replace function public.category_summaries()
returns table (
  category text,
  offer_count integer,
  last_modified timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  with today as (select (now() at time zone 'utc')::date as d)
  select
    c.category,
    count(*)::integer,
    greatest(
      max(coalesce(c.updated_at, c.created_at)),
      max(c.starts_at::timestamp at time zone 'utc')
    )
  from public.coupons c
  cross join today t
  where c.category is not null
    and (c.starts_at is null or c.starts_at <= t.d)
    and c.expires_at >= t.d
  group by c.category;
$$;

-- One row per brand with live offers ------------------------------------------

create or replace function public.brand_summaries()
returns table (
  slug text,
  label text,
  offer_count integer,
  last_modified timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  with today as (select (now() at time zone 'utc')::date as d)
  select
    b.slug,
    b.label,
    count(*)::integer,
    greatest(
      max(coalesce(c.updated_at, c.created_at)),
      max(c.starts_at::timestamp at time zone 'utc')
    )
  from public.coupons c
  join public.brands b on b.label = c.brand
  cross join today t
  where (c.starts_at is null or c.starts_at <= t.d)
    and c.expires_at >= t.d
  group by b.slug, b.label;
$$;

revoke all on function public.store_summaries() from public;
revoke all on function public.category_summaries() from public;
revoke all on function public.brand_summaries() from public;
grant execute on function public.store_summaries() to anon, authenticated, service_role;
grant execute on function public.category_summaries() to anon, authenticated, service_role;
grant execute on function public.brand_summaries() to anon, authenticated, service_role;

commit;
