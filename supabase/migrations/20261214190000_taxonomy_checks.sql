-- Category, subcategory and gender accept only the values of
-- lib/constants/taxonomy.ts. 39 coupons were once inserted by SQL with
-- "Clothing" instead of "clothing" and dropped out of the category filters.
-- The admin forms already check these values; this stops what goes around them.
-- A subcategory must belong to its category. Empty (null) stays allowed.
-- lib/taxonomy-sync.test.ts compares these lists with the code: a change to
-- the taxonomy needs a new migration that drops and re-adds these checks.
-- Checked before: no existing row breaks the rules (14 December 2026).
-- The saved "Taxonomy check" query in the SQL Editor is no longer needed.

begin;

alter table public.coupons
  add constraint coupons_category_known
    check (category in ('shoes', 'clothing', 'accessories', 'beauty', 'home', 'gifts')),
  add constraint coupons_subcategory_matches_category
    check (
      subcategory is null
      or (
        category is not null
        and (category, subcategory) in (
          ('shoes', 'sneakers-athletic'),
          ('shoes', 'boots-booties'),
          ('shoes', 'sandals-flip-flops'),
          ('shoes', 'heels'),
          ('shoes', 'flats-loafers'),
          ('shoes', 'dress-shoes-oxfords'),
          ('shoes', 'slippers'),
          ('clothing', 'tops-tshirts'),
          ('clothing', 'sweatshirts-hoodies'),
          ('clothing', 'sweaters'),
          ('clothing', 'dresses'),
          ('clothing', 'jeans-pants'),
          ('clothing', 'activewear'),
          ('clothing', 'coats-jackets'),
          ('clothing', 'suits-blazers'),
          ('clothing', 'sleepwear-loungewear'),
          ('clothing', 'swimwear'),
          ('accessories', 'handbags-wallets-backpacks'),
          ('accessories', 'luggage-travel'),
          ('accessories', 'jewelry'),
          ('accessories', 'watches'),
          ('accessories', 'belts'),
          ('accessories', 'sunglasses'),
          ('accessories', 'hats-gloves-scarves'),
          ('beauty', 'skincare'),
          ('beauty', 'makeup'),
          ('beauty', 'fragrance'),
          ('beauty', 'hair-care'),
          ('beauty', 'grooming'),
          ('home', 'bedding'),
          ('home', 'bath'),
          ('home', 'kitchen-dining'),
          ('home', 'furniture'),
          ('home', 'decor'),
          ('gifts', 'gift-sets'),
          ('gifts', 'gift-cards'),
          ('gifts', 'stocking-stuffers'),
          ('gifts', 'gifts-under-25'),
          ('gifts', 'gifts-under-50')
        )
      )
    ),
  add constraint coupons_gender_known
    check (gender in ('men', 'women', 'kids', 'unisex'));

alter table public.guides
  add constraint guides_category_known
    check (category in ('shoes', 'clothing', 'accessories', 'beauty', 'home', 'gifts')),
  add constraint guides_gender_known
    check (gender in ('men', 'women', 'kids', 'unisex'));

commit;
