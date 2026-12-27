// lib/constants/admin.ts

import { AMAZON_IMPORT_PATH } from "@/lib/constants/amazon";

const ADMIN_ROOT = "/admin";

/** Dashboard: a coupon "expires soon" when its last day is within this many days. */
export const EXPIRING_SOON_DAYS = 3;
/** Dashboard: how many rows each "Needs attention" list shows before "+N more". */
export const ATTENTION_LIST_LIMIT = 8;
/** The coupon a new one is copied from: /admin/coupons/new?from=<id> */
export const DUPLICATE_PARAM = "from";
/** Every admin address in one place: pages, redirects and revalidation use these. */
export const ADMIN_ROUTES = {
  dashboard: ADMIN_ROOT,
  amazonImport: AMAZON_IMPORT_PATH,
  amazonLink: (asin: string) => `${AMAZON_IMPORT_PATH}/link/${asin}`,
  storeProductNew: `${ADMIN_ROOT}/store-products/new`,
  quickAdd: `${ADMIN_ROOT}/quick-add`,
  stores: `${ADMIN_ROOT}/stores`,
  storeNew: `${ADMIN_ROOT}/stores/new`,
  storeEdit: (id: string) => `${ADMIN_ROOT}/stores/${id}/edit`,
  coupons: `${ADMIN_ROOT}/coupons`,
  couponNew: `${ADMIN_ROOT}/coupons/new`,
  couponEdit: (id: string) => `${ADMIN_ROOT}/coupons/${id}/edit`,
  /** Add Coupon filled from an existing coupon: the weekly refresh of product deals */
  couponDuplicate: (id: string) =>
    `${ADMIN_ROOT}/coupons/new?${DUPLICATE_PARAM}=${id}`,
  shopLinks: `${ADMIN_ROOT}/shop-links`,
  shopLinkNew: `${ADMIN_ROOT}/shop-links/new`,
  shopLinkEdit: (id: string) => `${ADMIN_ROOT}/shop-links/${id}/edit`,
  guides: `${ADMIN_ROOT}/guides`,
  guideNew: `${ADMIN_ROOT}/guides/new`,
  guideEdit: (id: string) => `${ADMIN_ROOT}/guides/${id}/edit`,
  pins: `${ADMIN_ROOT}/pins`,
  /** Editorial texts of About, Contact, How we verify and the categories */
  pages: `${ADMIN_ROOT}/pages`,
  pageEdit: (key: string) =>
    `${ADMIN_ROOT}/pages/edit?key=${encodeURIComponent(key)}`,
} as const;
export interface AdminNavItem {
  label: string;
  href: string;
  /** Dashboard is active only on its own page, other items on their sub-pages too. */
  exact?: boolean;
}

export const ADMIN_NAV: readonly AdminNavItem[] = [
  { label: "Dashboard", href: ADMIN_ROUTES.dashboard, exact: true },
  { label: "Stores", href: ADMIN_ROUTES.stores },
  { label: "Coupons", href: ADMIN_ROUTES.coupons },
  { label: "Links", href: ADMIN_ROUTES.shopLinks },
  { label: "Guides", href: ADMIN_ROUTES.guides },
  { label: "Pins", href: ADMIN_ROUTES.pins },
  { label: "Pages", href: ADMIN_ROUTES.pages },
  { label: "Amazon Import", href: ADMIN_ROUTES.amazonImport },
  { label: "Add from store", href: ADMIN_ROUTES.storeProductNew },
];

/** Admin list address with filters: withQuery(ADMIN_ROUTES.coupons, { status: "expired" }). */
export function withQuery(
  path: string,
  params: Record<string, string>,
): string {
  const query = new URLSearchParams(params).toString();
  return query ? `${path}?${query}` : path;
}

/** Green: done. Amber: done, but read this. Red: not done. */
export type NoticeTone = "success" | "warning" | "error";

/**
 * Short messages shown after an action. The key travels in the address: ?notice=saved
 * Confirmations disappear by themselves; warnings and errors (sticky) stay until closed, so they can't be missed.
 */
export const ADMIN_NOTICES = {
  saved: { text: "Saved ✓", tone: "success", sticky: false },
  created: { text: "Created ✓", tone: "success", sticky: false },
  added: { text: "Added ✓", tone: "success", sticky: false },
  addedKept: {
    text: "Added ✓ The product was already in the catalog, so its saved title and photo were kept. Use Edit product to change them.",
    tone: "warning",
    sticky: true,
  },
  deleted: { text: "Deleted ✓", tone: "success", sticky: false },
  verified: { text: "Verified ✓", tone: "success", sticky: false },
  expired: { text: "Expired ✓", tone: "success", sticky: false },
  started: { text: "Live now ✓", tone: "success", sticky: false },
  notChanged: {
    text: "Nothing was changed: the row is missing or you have no permission.",
    tone: "error",
    sticky: true,
  },
  indexnowSent: {
    text: "Pages sent to search engines ✓",
    tone: "success",
    sticky: false,
  },
  indexnowFailed: {
    text: "IndexNow did not accept the pages. Check INDEXNOW_KEY in Vercel.",
    tone: "error",
    sticky: true,
  },
} as const satisfies Record<
  string,
  { text: string; tone: NoticeTone; sticky: boolean }
>;

export type AdminNotice = keyof typeof ADMIN_NOTICES;

export const NOTICE_PARAM = "notice";
export const NOTICE_VISIBLE_MS = 3000;

export function isAdminNotice(value: string | null): value is AdminNotice {
  return value !== null && Object.hasOwn(ADMIN_NOTICES, value);
}

/** Adds ?notice=… to an address that may already have filters: /admin/coupons?status=active&notice=saved */
export function withNotice(path: string, notice: AdminNotice): string {
  const [base, query = ""] = path.split("?");
  const params = new URLSearchParams(query);
  params.set(NOTICE_PARAM, notice);
  return `${base}?${params.toString()}`;
}

/** Hidden field and query parameter that carry "where to go back" after a save. */
export const RETURN_TO_PARAM = "returnTo";

const GUIDE_EDIT_PATH = new RegExp(
  `^${ADMIN_ROUTES.guides}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/edit$`,
);

/**
 * Where to go after saving a shop link: the links list (with filters), or the
 * guide editor the admin came from ("Edit product" on a guide item).
 */
export function safeShopLinkReturnTo(value: unknown): string {
  return typeof value === "string" && GUIDE_EDIT_PATH.test(value)
    ? value
    : safeAdminReturnTo(value, ADMIN_ROUTES.shopLinks);
}

/** Opens a shop link for editing and comes back to the guide after Save. */
export function shopLinkEditFromGuide(linkId: string, guideId: string): string {
  return withQuery(ADMIN_ROUTES.shopLinkEdit(linkId), {
    [RETURN_TO_PARAM]: ADMIN_ROUTES.guideEdit(guideId),
  });
}

/**
 * The list address to go back to, only if it is that list (with or without filters).
 * Anything else, such as another site or another section, falls back to the plain list.
 */
export function safeAdminReturnTo(value: unknown, listPath: string): string {
  return typeof value === "string" &&
    (value === listPath || value.startsWith(`${listPath}?`))
    ? value
    : listPath;
}
