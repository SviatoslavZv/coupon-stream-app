-- supabase/migrations/20261224180000_coupon_indexes.sql
-- Audit 24.12: coupons had no index besides brand and asin. With the network
-- import the table grows to tens of thousands of rows, and every read below
-- would scan all of it.
--
-- store_id            — the store page (stores → coupons), and the foreign key:
--                       deleting a store looks up its coupons by it
-- (category, expires) — the category page: one category, only live coupons
-- expires_at          — "live" filters, the nightly cleanup of old expired coupons
--
-- "if not exists": safe to run twice. Without "concurrently": the table is
-- small today, building takes milliseconds.

begin;

create index if not exists coupons_store_id_idx
  on public.coupons (store_id);

create index if not exists coupons_category_expires_idx
  on public.coupons (category, expires_at);

create index if not exists coupons_expires_at_idx
  on public.coupons (expires_at);

commit;
