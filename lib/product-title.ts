// lib/product-title.ts

import { escapeRegExp } from "@/lib/utils";

/**
 * Swaps the brand at the start of a product title when the brand is changed in the form:
 * "Hanes EcoSmart Hoodie" with brand Hanes → Champion becomes "Champion EcoSmart Hoodie".
 */
export function replaceBrandPrefix(
  title: string,
  oldBrand: string,
  newBrand: string,
): string {
  const withoutOld = oldBrand
    ? title.replace(new RegExp(`^\\s*${escapeRegExp(oldBrand)}\\s+`, "i"), "")
    : title;
  const rest = withoutOld.trim();

  if (!newBrand) return rest;
  if (rest.toLowerCase().startsWith(`${newBrand.toLowerCase()} `)) return rest;
  return `${newBrand} ${rest}`;
}
