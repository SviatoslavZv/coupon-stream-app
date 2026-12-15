// lib/write-check.ts

// Supabase reports no error when an update or delete changes no row: RLS hid the
// row from this user, or the row is gone. Ask for the changed rows back with
// .select("id") and pass the answer here, so "nothing changed" counts as a failure.

/** The answer of a Supabase update or delete that ends with .select(…). */
export interface WriteResult {
  data: readonly unknown[] | null;
  error: { message: string } | null;
}

export const NOTHING_CHANGED =
  "no row was changed (missing row or no permission)";

/** What went wrong with the write, or null when at least one row changed. */
export function writeFailure({ data, error }: WriteResult): string | null {
  if (error) return error.message;
  if (!data || data.length === 0) return NOTHING_CHANGED;
  return null;
}
