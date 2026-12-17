-- Base of the migration chain: stores and coupons as they stood before the
-- first migration file (28 October 2026). They were created in the Supabase
-- dashboard, so no file described them; the later migrations add to them
-- (asin, image_url, starts_at, brand key, https and taxonomy checks, banner size,
-- admin-only writes). Rebuilt on 17 December 2026 from the live database,
-- minus what those later files add, so the whole chain replays on an empty
-- database (a test copy for the network import of stage C).
--
-- The live database already has all of this: do not run this file there.
-- If the Supabase CLI is ever linked, mark it as applied instead:
--   supabase migration repair --status applied 20261027000000
--
-- Not described here, on purpose:
-- - rls_auto_enable() and its event trigger: created by Supabase itself
--   (the "enable RLS on new tables" project setting), not by us.
-- - the nightly cron job cleanup-old-expired-coupons and its function:
--   see 20261119200000_secure_expired_coupons_cleanup.sql.
--
-- Two details could not be read back and are the closest match:
-- - the first write policies ("Authenticated can ..."): their condition is
--   recorded as true in 20261212180000, which replaced them;
-- - increment_coupon_click(): 20261109120000 replaced its text; the same
--   text is used here.

begin;

-- Sets updated_at on every change; used by the triggers of all tables.
-- The body is kept letter for letter as on the live database.
create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
as $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

create table public.stores (
  id uuid not null default gen_random_uuid() primary key,
  slug text not null unique,
  name text not null,
  logo_url text not null,
  affiliate_link text,
  created_at timestamptz default now(),
  website_url text,
  updated_at timestamptz default now(),
  banner_url text,
  banner_link text
);

create table public.coupons (
  id uuid not null default gen_random_uuid() primary key,
  store_id uuid not null references public.stores (id) on delete cascade,
  type text not null check (type in ('code', 'sale')),
  discount_label text not null,
  title text not null,
  code text,
  description text not null,
  expires_at date not null,
  created_at timestamptz default now(),
  category text,
  subcategory text,
  gender text,
  brand text,
  last_verified_at timestamptz,
  updated_at timestamptz default now(),
  click_count integer not null default 0,
  affiliate_link text
);

create trigger set_stores_updated_at
  before update on public.stores
  for each row execute function public.update_updated_at_column();

-- 20261109120000 recreates this one so that a click does not touch updated_at
create trigger set_coupons_updated_at
  before update on public.coupons
  for each row execute function public.update_updated_at_column();

-- Counts a visitor's click; runs as its owner, so visitors need no write rights
create or replace function public.increment_coupon_click(coupon_id_input uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.coupons
  set click_count = click_count + 1
  where id = coupon_id_input;
end;
$$;

alter table public.stores enable row level security;
alter table public.coupons enable row level security;

create policy "Public can read stores"
  on public.stores for select to anon using (true);
create policy "Authenticated can read stores"
  on public.stores for select to authenticated using (true);
create policy "Authenticated can insert stores"
  on public.stores for insert to authenticated with check (true);
create policy "Authenticated can update stores"
  on public.stores for update to authenticated using (true) with check (true);
create policy "Authenticated can delete stores"
  on public.stores for delete to authenticated using (true);

create policy "Public can read coupons"
  on public.coupons for select to anon using (true);
create policy "Authenticated can read coupons"
  on public.coupons for select to authenticated using (true);
create policy "Authenticated can insert coupons"
  on public.coupons for insert to authenticated with check (true);
create policy "Authenticated can update coupons"
  on public.coupons for update to authenticated using (true) with check (true);
create policy "Authenticated can delete coupons"
  on public.coupons for delete to authenticated using (true);

-- Table rights as on the live database: visitors (anon) only read, the admin
-- (authenticated) writes through the policies above, and the secret key
-- (service_role) reads nothing here (20261109200000 lets it read stores).
revoke all on public.stores, public.coupons from anon, authenticated, service_role;
grant select, references, trigger, truncate
  on public.stores, public.coupons to anon;
grant select, insert, update, delete, references, trigger, truncate
  on public.stores, public.coupons to authenticated;
grant references, trigger, truncate
  on public.stores, public.coupons to service_role;

commit;
