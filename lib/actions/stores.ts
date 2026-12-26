// lib/actions/stores.ts

"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { readFormId, requireFormId } from "@/lib/admin-actions";
import { revalidateOfferPages } from "@/lib/revalidate";
import { storePages } from "@/lib/touched-pages";
import { firstErrorMessage } from "@/lib/schemas/common";
import { StoreSchema, type StoreInput } from "@/lib/schemas/stores";
import { readFaqPairs } from "@/lib/schemas/faq";
import { ADMIN_ROUTES, withNotice } from "@/lib/constants/admin";
import { writeFailure } from "@/lib/write-check";
import type { FormState } from "@/types";

const UNIQUE_VIOLATION = "23505";

function toRow(input: StoreInput) {
  // A size is kept only whole and only with a banner (the database checks the same pair)
  const hasSize =
    input.bannerUrl !== null &&
    input.bannerWidth !== null &&
    input.bannerHeight !== null;

  return {
    slug: input.slug,
    name: input.name,
    logo_url: input.logoUrl,
    affiliate_link: input.affiliateLink,
    website_url: input.websiteUrl,
    banner_url: input.bannerUrl,
    banner_link: input.bannerLink,
    banner_width: hasSize ? input.bannerWidth : null,
    banner_height: hasSize ? input.bannerHeight : null,
    about: input.about,
    faq: input.faq,
  };
}

/** The form as the schema reads it: the FAQ pairs come from repeated fields */
function readStoreForm(formData: FormData) {
  return StoreSchema.safeParse({
    ...Object.fromEntries(formData),
    faq: readFaqPairs(formData),
  });
}

function saveErrorMessage(code: string | undefined): string {
  if (code === UNIQUE_VIOLATION) {
    return "A store with this slug already exists. Please choose a different one.";
  }
  return "Could not save the store. Please check the fields and try again.";
}

export async function createStore(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const parsed = readStoreForm(formData);
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const { error } = await supabase.from("stores").insert(toRow(parsed.data));
  if (error) {
    return { error: saveErrorMessage(error.code) };
  }

  // A new store has no coupons yet: its own page and the store lists
  revalidateOfferPages([{ kind: "store", key: parsed.data.slug }]);
  redirect(withNotice(ADMIN_ROUTES.stores, "created"));
}

export async function updateStore(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const id = readFormId(formData);
  if (id === null) {
    return { error: "Store not found." };
  }

  const parsed = readStoreForm(formData);
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  // Before the save: a new slug leaves the old address behind, and the
  // category and brand pages print the store's name next to its coupons
  const before = await storePages(supabase, id);

  const { data, error } = await supabase
    .from("stores")
    .update(toRow(parsed.data))
    .eq("id", id)
    .select("id");
  if (error) {
    return { error: saveErrorMessage(error.code) };
  }
  if (writeFailure({ data, error })) {
    return {
      error: "Store not found, or you have no permission to change it.",
    };
  }

  revalidateOfferPages([...before, { kind: "store", key: parsed.data.slug }]);
  redirect(withNotice(ADMIN_ROUTES.stores, "saved"));
}

export async function deleteStore(formData: FormData): Promise<void> {
  const supabase = await requireAdmin();

  const id = requireFormId(formData, "Store");
  // Read before the delete: the store's coupons go with it
  const before = await storePages(supabase, id);

  const failure = writeFailure(
    await supabase.from("stores").delete().eq("id", id).select("id"),
  );
  if (failure) {
    console.error(`Failed to delete store: ${failure}`);
  }

  revalidateOfferPages(before);
  redirect(withNotice(ADMIN_ROUTES.stores, failure ? "notChanged" : "deleted"));
}
