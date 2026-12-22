// lib/admin-stores.ts

// Store reads for the admin: dropdowns, the edit form and deep links.
// The public store queries live in lib/stores.ts.

import "server-only";
import { requireAdmin } from "@/lib/auth";
import { getPublicClient } from "@/lib/supabase/public";
import { buildDeepLink } from "@/lib/network-links";
import type { FaqItem } from "@/lib/constants/faq";
import { readStoredFaq } from "@/lib/schemas/faq";

export interface StoreOption {
  id: string;
  name: string;
}

export async function getStoreOptions(): Promise<StoreOption[]> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("stores")
    .select("id, name")
    .order("name");

  if (error) {
    throw new Error(`Failed to fetch store options: ${error.message}`);
  }

  return data;
}

/** A store with its site, to tell which store a pasted offer is for by the page it leads to. */
export interface StoreSiteOption extends StoreOption {
  websiteUrl: string | null;
}

export async function getStoreSiteOptions(): Promise<StoreSiteOption[]> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("stores")
    .select("id, name, website_url")
    .order("name");

  if (error) {
    throw new Error(`Failed to fetch store options: ${error.message}`);
  }

  return data.map(({ id, name, website_url }) => ({
    id,
    name,
    websiteUrl: website_url,
  }));
}

export interface AdminStoreRow {
  id: string;
  slug: string;
  name: string;
  logoUrl: string;
  affiliateLink: string | null;
  websiteUrl: string | null;
  bannerUrl: string | null;
  bannerLink: string | null;
  bannerWidth: number | null;
  bannerHeight: number | null;
  about: string | null;
  faq: FaqItem[];
}

export async function getStoreById(id: string): Promise<AdminStoreRow | null> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("stores")
    .select(
      "id, slug, name, logo_url, affiliate_link, website_url, banner_url, banner_link, banner_width, banner_height, about, faq",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch store: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    slug: data.slug,
    name: data.name,
    logoUrl: data.logo_url,
    affiliateLink: data.affiliate_link,
    websiteUrl: data.website_url,
    bannerUrl: data.banner_url,
    bannerLink: data.banner_link,
    bannerWidth: data.banner_width,
    bannerHeight: data.banner_height,
    about: data.about,
    faq: readStoredFaq(data.faq),
  };
}

export async function getStoreIdBySlug(slug: string): Promise<string | null> {
  const supabase = getPublicClient();

  const { data, error } = await supabase
    .from("stores")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch store: ${error.message}`);
  }

  return data?.id ?? null;
}

export interface DeepLinkStore extends StoreOption {
  websiteUrl: string;
}

/** Stores whose affiliate link can be turned into a product deep link, with their sites. */
export async function getDeepLinkStores(): Promise<DeepLinkStore[]> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("stores")
    .select("id, name, affiliate_link, website_url")
    .order("name");

  if (error) {
    throw new Error(`Failed to fetch store options: ${error.message}`);
  }

  // The homepage is a page of the store too: if it works, any product page will
  return data.flatMap(({ id, name, affiliate_link, website_url }) =>
    website_url !== null &&
    buildDeepLink(affiliate_link, website_url, website_url).ok
      ? [{ id, name, websiteUrl: website_url }]
      : [],
  );
}

/**
 * Deep link to a product page of one store, or null when the store or its links are not set up.
 * Used to prefill a sale coupon for a product the bookmarklet sent.
 */
export async function getStoreProductDeepLink(
  storeId: string,
  productUrl: string,
): Promise<string | null> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("stores")
    .select("affiliate_link, website_url")
    .eq("id", storeId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch store links: ${error.message}`);
  }
  if (!data) return null;

  const link = buildDeepLink(data.affiliate_link, data.website_url, productUrl);
  return link.ok ? link.url : null;
}

/** The same stores for a dropdown: id and name only. */
export async function getDeepLinkStoreOptions(): Promise<StoreOption[]> {
  return (await getDeepLinkStores()).map(({ id, name }) => ({ id, name }));
}
