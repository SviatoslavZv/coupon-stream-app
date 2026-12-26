// lib/actions/guides.ts

"use server";

import { revalidateGuides } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { readFormId } from "@/lib/admin-actions";
import { firstErrorMessage } from "@/lib/schemas/common";
import { GuideSchema, type GuideInput } from "@/lib/schemas/guides";
import { readFaqPairs } from "@/lib/schemas/faq";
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
    how_to_choose: input.howToChoose,
    faq: input.faq,
    is_published: input.isPublished,
  };
}

/** The form as the schema reads it: the FAQ pairs come from repeated fields */
function readGuideForm(formData: FormData) {
  return GuideSchema.safeParse({
    ...Object.fromEntries(formData),
    faq: readFaqPairs(formData),
  });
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

export async function createGuide(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const parsed = readGuideForm(formData);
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

  revalidateGuides();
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

  const parsed = readGuideForm(formData);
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

  revalidateGuides();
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

  revalidateGuides();
  redirect(withNotice(ADMIN_ROUTES.guides, failure ? "notChanged" : "deleted"));
}
