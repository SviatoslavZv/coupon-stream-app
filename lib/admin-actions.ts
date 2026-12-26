// lib/admin-actions.ts

// Small steps that every admin server action repeats: reading the row id from the
// form and refreshing the admin pages afterwards. Kept outside the "use server" files,
// because those may export only the actions themselves.

import "server-only";
import { revalidateEverything } from "@/lib/revalidate";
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
 * After any admin write: the whole site is rebuilt on its next visits, from
 * fresh data (lib/revalidate.ts). The admin sees the change right away.
 * Admin saves are rare, so dropping everything is simplest for now; the
 * network import rebuilds only the pages it changed.
 */
export function revalidateSite(): void {
  revalidateEverything();
}
