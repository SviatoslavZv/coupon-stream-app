// lib/actions/guides.ts

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { readFormId, revalidateAdmin } from "@/lib/admin-actions";
import { firstErrorMessage } from "@/lib/schemas/common";
import { GuideSchema, type GuideInput } from "@/lib/schemas/guides";
import { ADMIN_ROUTES, withNotice } from "@/lib/constants/admin";
import { SITE_URL } from "@/lib/constants/site";
import { submitToIndexNow } from "@/lib/indexnow";
import { writeFailure } from "@/lib/write-check";
import type { FormState } from "@/types";

const UNIQUE_VIOLATION = "23505";

function toRow(input: GuideInput) {
  return {
    title: input.title,
    slug: input.slug,
    intro: input.intro,
    meta_description: input.metaDescription,
    category: input.category,
    gender: input.gender,
    event_slug: input.eventSlug,
    is_published: input.isPublished,
  };
}

function saveErrorMessage(code: string | undefined): string {
  if (code === UNIQUE_VIOLATION) {
    return "A guide with this slug already exists. Please choose a different one.";
  }
  return "Could not save the guide. Please check the fields and try again.";
}

/**
 * A published guide goes to IndexNow at once, with the guide list that shows it,
 * instead of waiting for the nightly cron. Runs after the answer is sent
 * (after()), so saving is not slower; a failed ping changes nothing for the admin.
 */
function announcePublishedGuide(slug: string, isPublished: boolean) {
  if (!isPublished) return;
  after(async () => {
    const result = await submitToIndexNow([
      `${SITE_URL}/guides/${slug}`,
      `${SITE_URL}/guides`,
    ]);
    if (result.status === "failed") {
      console.error(`IndexNow for guide "${slug}" failed: ${result.reason}`);
    }
  });
}

function revalidateGuide(slug: string) {
  revalidateAdmin();
  revalidatePath(`/guides/${slug}`);
}

export async function createGuide(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const parsed = GuideSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const { data, error } = await supabase
    .from("guides")
    .insert({
      ...toRow(parsed.data),
      published_at: parsed.data.isPublished ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error) {
    return { error: saveErrorMessage(error.code) };
  }

  revalidateGuide(parsed.data.slug);
  announcePublishedGuide(parsed.data.slug, parsed.data.isPublished);
  redirect(withNotice(ADMIN_ROUTES.guideEdit(data.id), "created"));
}

export async function updateGuide(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const id = readFormId(formData);
  if (id === null) {
    return { error: "Guide not found." };
  }

  const parsed = GuideSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const { data: current, error: readError } = await supabase
    .from("guides")
    .select("slug, published_at")
    .eq("id", id)
    .maybeSingle();

  if (readError || !current) {
    return { error: "Guide not found." };
  }

  const publishedAt =
    parsed.data.isPublished && current.published_at === null
      ? new Date().toISOString()
      : current.published_at;

  const { data, error } = await supabase
    .from("guides")
    .update({ ...toRow(parsed.data), published_at: publishedAt })
    .eq("id", id)
    .select("id");

  if (error) {
    return { error: saveErrorMessage(error.code) };
  }
  if (writeFailure({ data, error })) {
    return {
      error: "Guide not found, or you have no permission to change it.",
    };
  }

  revalidateGuide(current.slug);
  if (current.slug !== parsed.data.slug) {
    revalidateGuide(parsed.data.slug);
  }
  announcePublishedGuide(parsed.data.slug, parsed.data.isPublished);
  redirect(withNotice(ADMIN_ROUTES.guides, "saved"));
}

export async function deleteGuide(formData: FormData) {
  const supabase = await requireAdmin();

  const id = readFormId(formData);
  if (id === null) {
    return;
  }

  const failure = writeFailure(
    await supabase.from("guides").delete().eq("id", id).select("id"),
  );
  if (failure) {
    console.error(`Failed to delete guide: ${failure}`);
  }

  revalidateAdmin();
  redirect(withNotice(ADMIN_ROUTES.guides, failure ? "notChanged" : "deleted"));
}
