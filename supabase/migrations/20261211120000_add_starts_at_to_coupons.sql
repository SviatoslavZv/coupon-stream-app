-- A coupon can be added before its offer starts: it stays hidden from visitors
-- until starts_at and goes live by itself on that day. Empty = live at once,
-- so every existing coupon keeps working as before.

begin;

alter table public.coupons
  add column starts_at date,
  add constraint coupons_starts_before_expiry
    check (starts_at is null or starts_at <= expires_at);

-- Visitors (the anon role) never see a coupon before its start day, not even
-- through the database API. "as restrictive" adds this condition on top of the
-- existing read policy instead of replacing it. Days are counted in UTC, like
-- the expiry date: networks start offers at 00:00 GMT.
create policy "Visitors see coupons from their start day"
  on public.coupons
  as restrictive
  for select
  to anon
  using (starts_at is null or starts_at <= (now() at time zone 'utc')::date);

commit;
