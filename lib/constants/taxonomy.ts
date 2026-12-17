// lib/constants/taxonomy.ts

// The database checks the same values (CHECK constraints on coupons and guides).
// Changing a category, subcategory or gender here needs a migration that updates
// those checks: lib/taxonomy-sync.test.ts fails until the two lists match.

export const CATEGORIES = [
  {
    slug: "shoes",
    label: "Shoes",
    subcategories: [
      { slug: "sneakers-athletic", label: "Sneakers & Athletic" },
      { slug: "boots-booties", label: "Boots & Booties" },
      { slug: "sandals-flip-flops", label: "Sandals & Flip-Flops" },
      { slug: "heels", label: "Heels" },
      { slug: "flats-loafers", label: "Flats & Loafers" },
      { slug: "dress-shoes-oxfords", label: "Dress Shoes & Oxfords" },
      { slug: "slippers", label: "Slippers" },
    ],
  },
  {
    slug: "clothing",
    label: "Clothing",
    subcategories: [
      { slug: "tops-tshirts", label: "Tops & T-Shirts" },
      { slug: "sweatshirts-hoodies", label: "Sweatshirts & Hoodies" },
      { slug: "sweaters", label: "Sweaters" },
      { slug: "dresses", label: "Dresses" },
      { slug: "jeans-pants", label: "Jeans & Pants" },
      { slug: "activewear", label: "Activewear" },
      { slug: "coats-jackets", label: "Coats & Jackets" },
      { slug: "suits-blazers", label: "Suits & Blazers" },
      { slug: "sleepwear-loungewear", label: "Sleepwear & Loungewear" },
      { slug: "swimwear", label: "Swimwear" },
    ],
  },
  {
    slug: "accessories",
    label: "Accessories",
    subcategories: [
      {
        slug: "handbags-wallets-backpacks",
        label: "Handbags, Wallets & Backpacks",
      },
      { slug: "luggage-travel", label: "Luggage & Travel" },
      { slug: "jewelry", label: "Jewelry" },
      { slug: "watches", label: "Watches" },
      { slug: "belts", label: "Belts" },
      { slug: "sunglasses", label: "Sunglasses" },
      { slug: "hats-gloves-scarves", label: "Hats, Gloves & Scarves" },
    ],
  },
  {
    slug: "beauty",
    label: "Beauty",
    subcategories: [
      { slug: "skincare", label: "Skincare" },
      { slug: "makeup", label: "Makeup" },
      { slug: "fragrance", label: "Fragrance" },
      { slug: "hair-care", label: "Hair Care" },
      { slug: "grooming", label: "Grooming" },
    ],
  },
  {
    slug: "home",
    label: "Home",
    subcategories: [
      { slug: "bedding", label: "Bedding" },
      { slug: "bath", label: "Bath" },
      { slug: "kitchen-dining", label: "Kitchen & Dining" },
      { slug: "furniture", label: "Furniture" },
      { slug: "decor", label: "Decor" },
    ],
  },
  {
    slug: "gifts",
    label: "Gifts",
    subcategories: [
      { slug: "gift-sets", label: "Gift Sets" },
      { slug: "gift-cards", label: "Gift Cards" },
      { slug: "stocking-stuffers", label: "Stocking Stuffers" },
      { slug: "gifts-under-25", label: "Gifts Under $25" },
      { slug: "gifts-under-50", label: "Gifts Under $50" },
    ],
  },
] as const;

export const GENDERS = [
  { slug: "men", label: "Men" },
  { slug: "women", label: "Women" },
  { slug: "kids", label: "Kids" },
  { slug: "unisex", label: "Unisex" },
] as const;

// Brands live in the database (table brands, lib/brands.ts)

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];
export type GenderSlug = (typeof GENDERS)[number]["slug"];

/** Every slug of the taxonomy with its readable name: categories, subcategories and genders */
const LABEL_BY_SLUG: ReadonlyMap<string, string> = new Map<string, string>([
  ...CATEGORIES.flatMap((category) => [
    [category.slug, category.label] as const,
    ...category.subcategories.map((sub) => [sub.slug, sub.label] as const),
  ]),
  ...GENDERS.map((gender) => [gender.slug, gender.label] as const),
]);

/** "sneakers-athletic" → "Sneakers & Athletic"; anything else (a brand name) comes back as it is */
export function taxonomyLabel(value: string): string {
  return LABEL_BY_SLUG.get(value) ?? value;
}

export function getSubcategories(categorySlug: string) {
  return CATEGORIES.find((c) => c.slug === categorySlug)?.subcategories ?? [];
}
