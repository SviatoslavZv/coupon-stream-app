// lib/admin-actions.ts

// Small steps that every admin server action repeats: reading the row id from the
// form and refreshing the admin pages afterwards. Kept outside the "use server" files,
// because those may export only the actions themselves.

import "server-only";
import { STORE_INDEX_PATH } from "@/lib/store-index";
import { revalidatePath } from "next/cache";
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
 * After any admin write: every page, public and admin, is rebuilt on its next visit.
 * Public pages are cached for up to an hour (app/(site)/layout.tsx), so a change
 * must reset that cache at once. Writes are rare, so resetting all is simplest.
 */
export function revalidateSite(): void {
  revalidatePath("/", "layout");
  // Routes of their own, outside the page layouts
  revalidatePath("/sitemap.xml");
  revalidatePath(STORE_INDEX_PATH);
}
