-- The size of the store banner, measured once by the admin form preview.
-- With width and height the store page reserves the banner's exact place
-- before the picture loads, so the coupons below no longer jump down.
-- Empty (null) is allowed: the page then works as before, without the reserved place.

begin;

alter table public.stores
  add column banner_width integer,
  add column banner_height integer,
  add constraint stores_banner_size_positive
    check (banner_width > 0 and banner_height > 0),
  -- Both or neither: half a size cannot reserve a place
  add constraint stores_banner_size_pair
    check ((banner_width is null) = (banner_height is null));

commit;
