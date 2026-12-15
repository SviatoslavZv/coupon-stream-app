// lib/guide-items.ts

import "server-only";
import { revalidatePath } from "next/cache";
import type { TypedSupabaseClient } from "@/lib/supabase/types";
import type { GuideItemSource } from "@/lib/constants/guides";
import { planInsert } from "@/lib/guide-order";
import { ADMIN_ROUTES } from "@/lib/constants/admin";
import { writeFailure } from "@/lib/write-check";

export const UNIQUE_VIOLATION = "23505";

export async function revalidateGuidePages(
  supabase: TypedSupabaseClient,
  guideId: string,
) {
  const { data } = await supabase
    .from("guides")
    .select("slug")
    .eq("id", guideId)
    .maybeSingle();

  revalidatePath(ADMIN_ROUTES.dashboard, "layout");
  if (data?.slug) {
    revalidatePath(`/guides/${data.slug}`);
  }
}

/** Adds an item to a guide: at the end, or at position N (1 = first) when one is given. */
export async function appendGuideItem(
  supabase: TypedSupabaseClient,
  item: {
    guideId: string;
    source: GuideItemSource;
    itemId: string;
    comment: string;
    position?: number | null;
  },
): Promise<string | null> {
  const { data: current, error: readError } = await supabase
    .from("guide_items")
    .select("id, sort_order")
    .eq("guide_id", item.guideId);
  if (readError) {
    return "Could not read the guide. Please try again.";
  }

  const plan = planInsert(
    current.map((row) => ({ id: row.id, sortOrder: row.sort_order })),
    item.position ?? null,
  );

  // Make room first: sort_order is not unique, so the order of updates does not matter
  for (const move of plan.moves) {
    const moveFailure = writeFailure(
      await supabase
        .from("guide_items")
        .update({ sort_order: move.sortOrder })
        .eq("id", move.id)
        .select("id"),
    );
    if (moveFailure) {
      return "Could not make room in the guide. Please try again.";
    }
  }

  const { error } = await supabase.from("guide_items").insert({
    guide_id: item.guideId,
    shop_link_id: item.source === "shop_link" ? item.itemId : null,
    coupon_id: item.source === "coupon" ? item.itemId : null,
    sort_order: plan.sortOrder,
    comment: item.comment,
  });

  if (!error) return null;
  if (error.code === UNIQUE_VIOLATION)
    return "This item is already in the guide.";
  return "Could not add the item to the guide. Please try again.";
}
