// lib/catalog-match.ts

/** What the catalog keeps for a product, or what the admin typed for it */
export interface ProductCard {
  title: string;
  imageUrl: string | null;
}

/**
 * The photo without its query: stores ask for sizes and crops there (?wid=800&qlt=90),
 * so two addresses that differ only after "?" show the same picture.
 */
function photoKey(imageUrl: string): string {
  return imageUrl.split(/[?#]/)[0] ?? imageUrl;
}

/**
 * True when a product that is already in the catalog was typed differently this time.
 * The saved card is kept (other guides show it too), so the admin must hear about it.
 * An empty photo field is not a difference: it only means "no photo found".
 */
export function differsFromSaved(
  saved: ProductCard,
  typed: ProductCard,
): boolean {
  if (saved.title.trim() !== typed.title.trim()) return true;
  if (typed.imageUrl === null) return false;
  return (
    saved.imageUrl === null ||
    photoKey(typed.imageUrl) !== photoKey(saved.imageUrl)
  );
}
