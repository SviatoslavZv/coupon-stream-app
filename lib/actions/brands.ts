// lib/actions/brands.ts

"use server";

import { revalidateBrandList } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/auth";
import type { Brand } from "@/lib/brands";
import { firstErrorMessage } from "@/lib/schemas/common";
import { NewBrandSchema } from "@/lib/schemas/brands";

const UNIQUE_VIOLATION = "23505";

export type CreateBrandResult =
  { ok: true; brand: Brand } | { ok: false; error: string };

/** Adds a brand to the brands table, so forms can use it right away. */
export async function createBrand(
  rawLabel: string,
): Promise<CreateBrandResult> {
  const supabase = await requireAdmin();

  const parsed = NewBrandSchema.safeParse({ label: rawLabel });
  if (!parsed.success) {
    return { ok: false, error: firstErrorMessage(parsed.error) };
  }

  const { data, error } = await supabase
    .from("brands")
    .insert(parsed.data)
    .select("slug, label")
    .single();

  if (error) {
    return {
      ok: false,
      error:
        error.code === UNIQUE_VIOLATION
          ? "This brand is already in the list."
          : "Could not add the brand. Please try again.",
    };
  }

  // The forms list brands from the shared cache. Public pages change only
  // when a coupon uses the brand, and that coupon's save rebuilds them.
  revalidateBrandList();

  return { ok: true, brand: data };
}
