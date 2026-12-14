-- Address columns accept only a whole https address: https://, then no spaces
-- to the end. Two coupons once held a description and a link with " Category"
-- after it; the redirect sent visitors to those. The admin forms check the same
-- rule (isHttpsUrl in lib/utils.ts); this stops what goes around them (SQL,
-- the network import of stage C). Empty (null) stays allowed: the store link is used.
-- Checked before: no existing row breaks the rule (14 December 2026).

begin;

-- The older checks only looked at the start ('^https://'); the new ones replace them
alter table public.coupons drop constraint if exists coupons_image_url_check;
alter table public.shop_links drop constraint if exists shop_links_url_check;
alter table public.shop_links drop constraint if exists shop_links_image_url_check;

alter table public.coupons
  add constraint coupons_affiliate_link_https
    check (affiliate_link ~ '^https://\S+$'),
  add constraint coupons_image_url_https
    check (image_url ~ '^https://\S+$');

alter table public.stores
  add constraint stores_affiliate_link_https
    check (affiliate_link ~ '^https://\S+$'),
  add constraint stores_website_url_https
    check (website_url ~ '^https://\S+$'),
  add constraint stores_logo_url_https
    check (logo_url ~ '^https://\S+$'),
  add constraint stores_banner_url_https
    check (banner_url ~ '^https://\S+$'),
  add constraint stores_banner_link_https
    check (banner_link ~ '^https://\S+$');

alter table public.shop_links
  add constraint shop_links_url_https
    check (url ~ '^https://\S+$'),
  add constraint shop_links_image_url_https
    check (image_url ~ '^https://\S+$');

commit;
