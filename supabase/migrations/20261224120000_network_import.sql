-- supabase/migrations/20261224120000_network_import.sql
-- C2: room for the automatic import from the affiliate networks (CJ, Rakuten,
-- Impact). Nothing on the site reads these columns yet: the import modules (C3)
-- and the rules engine with the nightly cron (C4) come next.
--
-- 1. store_networks — which store is which advertiser in which network.
--    One store can be in several networks; one advertiser id belongs to one store.
-- 2. network_offers — the "hallway": every offer from a feed lands here as it
--    came, once per (network, external_id), and gets a status:
--      published — it is (or was) a coupon on the site
--      review    — waiting for the admin, with the reason
--      skipped   — dropped, with the reason
--    decided_by says whether the rules or the admin set the status.
-- 3. stores.source — 'manual' (added by hand) or 'feed' (created by the import).
--    Feed stores stay out of Google until they have enough live offers and a
--    logo; the rule is computed in code from live data, so no flag can go stale.
-- 4. coupons.source / network_offer_id / landing_url — a coupon from a feed
--    knows its offer, so the cleanup touches only those; manual coupons never.
--
-- Rights: the admin (RLS) and the server with the secret key (service_role,
-- the nightly import). Visitors cannot see store_networks or network_offers.

begin;

-- 1. store_networks ----------------------------------------------------------

create table public.store_networks (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  network text not null check (network in ('cj', 'rakuten', 'impact')),
  -- CJ advertiser-id, Rakuten mid, Impact campaign id: always text
  advertiser_id text not null check (char_length(advertiser_id) between 1 and 50),
  -- the name the network shows, to match and to read in the admin
  advertiser_name text check (char_length(advertiser_name) <= 200),
  -- per network: a store can be on auto in CJ and on review in Impact
  import_mode text not null default 'review'
    check (import_mode in ('auto', 'review', 'off')),
  -- active while the network lists us as a partner; ended when it stops
  -- (Belle Fare, KXKshop): the cleanup then takes this network's coupons down
  relationship text not null default 'active'
    check (relationship in ('active', 'ended')),
  -- the last import that saw this advertiser among our partners
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (network, advertiser_id)
);

create index store_networks_store_idx on public.store_networks (store_id);

create trigger set_store_networks_updated_at
  before update on public.store_networks
  for each row execute function public.update_updated_at_column();

-- 2. network_offers ----------------------------------------------------------

create table public.network_offers (
  id uuid primary key default gen_random_uuid(),
  network text not null check (network in ('cj', 'rakuten', 'impact')),
  -- CJ link-id, Rakuten offerid, Impact id
  external_id text not null check (char_length(external_id) between 1 and 100),
  advertiser_id text not null check (char_length(advertiser_id) between 1 and 50),
  -- null while the advertiser is not linked to a store yet
  store_network_id uuid references public.store_networks (id) on delete set null,

  -- the offer, normalised (lib, C3)
  title text not null check (char_length(title) between 1 and 500),
  description text check (char_length(description) <= 2000),
  code text check (char_length(code) <= 100),
  click_url text not null check (click_url ~ '^https://\S+$'),
  landing_url text check (landing_url ~ '^https://\S+$'),
  starts_at timestamptz,
  ends_at timestamptz,
  -- two-letter codes; empty = the network did not say
  countries text[] not null default '{}'
    check (array_length(countries, 1) is null or array_length(countries, 1) <= 50),
  -- the source fields as the network sent them, for checking a decision later
  raw jsonb not null default '{}'::jsonb
    check (pg_column_size(raw) <= 16384),
  -- hash of the normalised fields: an unchanged offer is not processed again
  content_hash text not null check (char_length(content_hash) between 1 and 64),

  status text not null check (status in ('published', 'review', 'skipped')),
  decided_by text not null default 'rules' check (decided_by in ('rules', 'admin')),
  -- why review or skipped ("no end date", "not for US", "store import off"…)
  reason text check (char_length(reason) <= 200),

  first_seen_at timestamptz not null default now(),
  -- the last import that found it in the feed; an offer gone from the feed
  -- keeps the old date, and the cleanup takes its coupon down
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (network, external_id),
  constraint network_offers_dates_order
    check (ends_at is null or starts_at is null or ends_at >= starts_at),
  constraint network_offers_reason_required
    check (status = 'published' or reason is not null)
);

create trigger set_network_offers_updated_at
  before update on public.network_offers
  for each row execute function public.update_updated_at_column();

-- The review queue (C5) reads only these, newest first
create index network_offers_review_idx
  on public.network_offers (first_seen_at desc)
  where status = 'review';
create index network_offers_store_network_idx
  on public.network_offers (store_network_id);
-- The cleanup looks for offers no longer seen in the feed
create index network_offers_last_seen_idx
  on public.network_offers (last_seen_at);

-- 3. stores.source -----------------------------------------------------------

alter table public.stores
  add column source text not null default 'manual'
    check (source in ('manual', 'feed'));

-- 4. coupons: where a coupon came from ---------------------------------------

alter table public.coupons
  add column source text not null default 'manual'
    check (source in ('manual', 'network')),
  -- restrict: an offer with a coupon is not deleted by mistake
  add column network_offer_id uuid
    references public.network_offers (id) on delete restrict,
  -- the store page the offer leads to (CJ destination, Rakuten landing page)
  add column landing_url text
    constraint coupons_landing_url_https check (landing_url ~ '^https://\S+$'),
  -- one offer is one coupon; a network coupon always has its offer
  add constraint coupons_network_offer_unique unique (network_offer_id),
  add constraint coupons_network_has_offer
    check (source = 'manual' or network_offer_id is not null);

-- Rights -----------------------------------------------------------------------

alter table public.store_networks enable row level security;
alter table public.network_offers enable row level security;

revoke all on public.store_networks from public, anon;
revoke all on public.network_offers from public, anon;

grant select, insert, update, delete on public.store_networks to authenticated, service_role;
grant select, insert, update, delete on public.network_offers to authenticated, service_role;

create policy "Admin can manage store_networks"
  on public.store_networks for all
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can manage network_offers"
  on public.network_offers for all
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- The nightly import (C4) creates and updates coupons and feed stores with the
-- secret key. Deleting stays with the admin: the import only expires coupons.
grant select, insert, update on public.coupons to service_role;
grant select, insert, update on public.stores to service_role;

commit;
