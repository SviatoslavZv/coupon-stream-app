// lib/admin-actions.ts

// Small steps that every admin server action repeats: reading the row id from the
// form and refreshing the admin pages afterwards. Kept outside the "use server" files,
// because those may export only the actions themselves.

import "server-only";
import { STORE_INDEX_PATH } from "@/lib/store-index";
import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/data-cache";
import { z } from "zod";

/** The hidden "id" field of an admin form, or null when it is missing or not a UUID. */
export function readFormId(formData: FormData): string | null {
  const id = z.uuid().safeParse(formData.get("id"));
  return id.success ? id.data : null;
}

/**
 * The same id for actions that have no form message to show (row buttons).
 * A missing id there means a broken page, so it stops the action with an error.
 */
export function requireFormId(formData: FormData, what: string): string {
  const id = readFormId(formData);
  if (id === null) {
    throw new Error(`${what} not found.`);
  }
  return id;
}

/**
 * After any admin write: every page, public and admin, is rebuilt on its next
 * visit, from fresh data. Two caches hold the site: the pages themselves (up to
 * an hour, app/(site)/layout.tsx) and the shared data cache (lib/data-cache.ts).
 * Both are dropped at once; expire 0 means nobody gets the old version after
 * a save, the admin sees the change right away. Writes are rare, so dropping
 * everything is simplest; the import drops only what it changed.
 */
export function revalidateSite(): void {
  revalidateTag(CACHE_TAGS.site, { expire: 0 });
  revalidatePath("/", "layout");
  // Routes of their own, outside the page layouts
  revalidatePath("/sitemap.xml");
  revalidatePath(STORE_INDEX_PATH);
}
