-- supabase/migrations/20261224200000_advisor_fixes.sql
-- Fixes from the Supabase Security and Performance Advisors (24.12).
-- What every role may see and do stays exactly the same.
--
-- 1. private.is_admin(): the one admin check. Every admin policy calls it as
--    (select private.is_admin()), so Postgres works it out once per query,
--    not once per row (lint 0003 auth_rls_initplan). The private schema is
--    not exposed through the API.
-- 2. guides, guide_items, shop_links, brands: one SELECT policy per role
--    instead of two overlapping ones (lint 0006 multiple_permissive_policies).
--    Visitors (anon): what is published. Signed-in: the same, or everything
--    for the admin. Admin writes: separate insert / update / delete policies.
-- 3. increment_coupon_click(): only the server's secret key may call it, so
--    nobody can raise click counts through /rest/v1/rpc (lint 0028/0029).
--    lib/redirect.ts calls it with the secret key; deploy that code before
--    or right after this migration: a click is never blocked, at worst one
--    count is skipped.
-- 4. rls_auto_enable(): Supabase's event-trigger helper, not meant to be
--    called by anyone; closed to visitors and signed-in users.
-- 5. update_updated_at_column(): fixed search_path (lint 0011).

begin;

-- 1. The admin check ----------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

-- Admin-only policies: same meaning, the check through is_admin()

alter policy "Admin can insert stores" on public.stores
  with check ((select private.is_admin()));
alter policy "Admin can update stores" on public.stores
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admin can delete stores" on public.stores
  using ((select private.is_admin()));

alter policy "Admin can insert coupons" on public.coupons
  with check ((select private.is_admin()));
alter policy "Admin can update coupons" on public.coupons
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admin can delete coupons" on public.coupons
  using ((select private.is_admin()));

alter policy "Admin can read click_log" on public.click_log
  using ((select private.is_admin()));

alter policy "Admin can manage store_networks" on public.store_networks
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admin can manage network_offers" on public.network_offers
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- 2. One SELECT policy per role ----------------------------------------------

-- guides
drop policy "Public can read published guides" on public.guides;
drop policy "Admin can manage guides" on public.guides;

create policy "Visitors read published guides" on public.guides
  for select to anon
  using (is_published = true);
create policy "Signed-in read published guides, admin all" on public.guides
  for select to authenticated
  using (is_published = true or (select private.is_admin()));
create policy "Admin can insert guides" on public.guides
  for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can update guides" on public.guides
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin can delete guides" on public.guides
  for delete to authenticated
  using ((select private.is_admin()));

-- guide_items: visible when their guide is published
drop policy "Public can read items of published guides" on public.guide_items;
drop policy "Admin can manage guide items" on public.guide_items;

create policy "Visitors read items of published guides" on public.guide_items
  for select to anon
  using (exists (
    select 1 from public.guides g
    where g.id = guide_items.guide_id and g.is_published = true
  ));
create policy "Signed-in read items of published guides, admin all"
  on public.guide_items
  for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.guides g
      where g.id = guide_items.guide_id and g.is_published = true
    )
  );
create policy "Admin can insert guide items" on public.guide_items
  for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can update guide items" on public.guide_items
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin can delete guide items" on public.guide_items
  for delete to authenticated
  using ((select private.is_admin()));

-- shop_links
drop policy "Public can read active shop links" on public.shop_links;
drop policy "Admin can manage shop links" on public.shop_links;

create policy "Visitors read active shop links" on public.shop_links
  for select to anon
  using (is_active = true);
create policy "Signed-in read active shop links, admin all" on public.shop_links
  for select to authenticated
  using (is_active = true or (select private.is_admin()));
create policy "Admin can insert shop links" on public.shop_links
  for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can update shop links" on public.shop_links
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin can delete shop links" on public.shop_links
  for delete to authenticated
  using ((select private.is_admin()));

-- brands: everyone reads every brand
drop policy "Public can read brands" on public.brands;
drop policy "Admin can manage brands" on public.brands;

create policy "Everyone reads brands" on public.brands
  for select to anon, authenticated
  using (true);
create policy "Admin can insert brands" on public.brands
  for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can update brands" on public.brands
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin can delete brands" on public.brands
  for delete to authenticated
  using ((select private.is_admin()));

-- 3. Click counting: the server only -------------------------------------------

revoke execute on function public.increment_coupon_click(uuid)
  from public, anon, authenticated;
grant execute on function public.increment_coupon_click(uuid) to service_role;

-- 4. Supabase's own helper -----------------------------------------------------

revoke execute on function public.rls_auto_enable()
  from public, anon, authenticated;

-- 5. Trigger function with a fixed search path ----------------------------------

alter function public.update_updated_at_column() set search_path = '';

commit;
