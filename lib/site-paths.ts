// lib/site-paths.ts
//
// Addresses of the public pages that are cached one by one, in one place:
// the cache rebuild (lib/revalidate.ts) must name exactly the pages the
// router serves.

export const storePath = (slug: string) => `/store/${slug.toLowerCase()}`;
export const categoryPath = (slug: string) => `/category/${slug.toLowerCase()}`;
export const brandPath = (slug: string) => `/brand/${slug.toLowerCase()}`;

/** Every guide page at once: there are few, and they show coupons of many stores */
export const GUIDE_PAGES_ROUTE = "/guides/[slug]";
