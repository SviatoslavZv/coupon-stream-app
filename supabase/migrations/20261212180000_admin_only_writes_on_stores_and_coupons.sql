-- stores and coupons predate the migrations: their write policies let any
-- signed-in user insert, update and delete rows (condition true).
-- Sign-ups are closed and the only account is the admin, but the rule must
-- not depend on that. Writes now need the admin role, the same check the
-- newer tables (brands, guides, guide_items, shop_links) use.
-- Read policies stay as they are. Visitor clicks go through
-- increment_coupon_click() and cron jobs use the secret key, so neither
-- depends on these policies.

begin;

drop policy "Authenticated can insert stores" on public.stores;
drop policy "Authenticated can update stores" on public.stores;
drop policy "Authenticated can delete stores" on public.stores;

drop policy "Authenticated can insert coupons" on public.coupons;
drop policy "Authenticated can update coupons" on public.coupons;
drop policy "Authenticated can delete coupons" on public.coupons;

create policy "Admin can insert stores"
  on public.stores for insert
  to authenticated
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can update stores"
  on public.stores for update
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can delete stores"
  on public.stores for delete
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can insert coupons"
  on public.coupons for insert
  to authenticated
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can update coupons"
  on public.coupons for update
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can delete coupons"
  on public.coupons for delete
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

commit;
