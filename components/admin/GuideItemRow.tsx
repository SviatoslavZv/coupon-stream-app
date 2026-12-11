"use client";

import { useActionState, useState } from "react";
import {
  moveGuideItem,
  moveGuideItemTo,
  removeGuideItem,
  updateGuideItemComment,
} from "@/lib/actions/guide-items";
import { GUIDE_ITEM_SOURCE_LABELS } from "@/lib/constants/guides";
import type { AdminDetailTone, AdminGuideItem } from "@/lib/guides";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { FIELD_CLASS } from "@/components/admin/form-styles";
import {
  buttonClass,
  DANGER_ACTION_CLASS,
  QUIET_ACTION_CLASS,
} from "@/components/ui/button-styles";
import CheckLinkAnchor from "@/components/admin/CheckLinkAnchor";

const DETAIL_TONE_CLASS: Record<AdminDetailTone, string> = {
  success: "text-green-700",
  warning: "text-amber-700",
  danger: "text-coupon",
};

export default function GuideItemRow({
  item,
  position,
  count,
  isFirst,
  isLast,
}: {
  item: AdminGuideItem;
  position: number;
  /** How many items the guide has: the highest position */
  count: number;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    updateGuideItemComment,
    null,
  );
  const [comment, setComment] = useState(item.comment);
  const isChanged = comment !== item.comment;

  return (
    <li
      className={`rounded-2xl border bg-white p-4 ${item.isVisible ? "border-line" : "border-coupon/40"}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wide text-ink/60">
            {position}. {item.storeName} ·{" "}
            {GUIDE_ITEM_SOURCE_LABELS[item.source]}
          </p>
          <p className="mt-0.5 font-medium text-ink">{item.title}</p>
          {item.checkLinks.length > 0 && (
            <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs">
              {item.checkLinks.map((link) => (
                <CheckLinkAnchor key={link.href} link={link} />
              ))}
            </p>
          )}
          {item.detail && (
            <p
              className={`mt-0.5 text-xs ${DETAIL_TONE_CLASS[item.detail.tone]}`}
            >
              {item.detail.text}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <form action={moveGuideItem} className="flex items-center gap-2">
            <input type="hidden" name="id" value={item.id} />
            <button
              type="submit"
              name="direction"
              value="up"
              disabled={isFirst}
              aria-label="Move up"
              className={QUIET_ACTION_CLASS}
            >
              ↑
            </button>
            <button
              type="submit"
              name="direction"
              value="down"
              disabled={isLast}
              aria-label="Move down"
              className={QUIET_ACTION_CLASS}
            >
              ↓
            </button>
          </form>

          <form action={moveGuideItemTo} className="flex items-center gap-1">
            <input type="hidden" name="id" value={item.id} />
            <input
              name="position"
              type="number"
              min={1}
              max={count}
              required
              placeholder={String(position)}
              aria-label="New position"
              className="w-12 rounded border border-line px-1 py-0.5 text-xs text-ink focus:border-coupon focus:outline-none"
            />
            <button type="submit" className={QUIET_ACTION_CLASS}>
              Move
            </button>
          </form>

          <form action={removeGuideItem}>
            <input type="hidden" name="id" value={item.id} />
            <ConfirmSubmitButton
              message="Remove this item from the guide? The link or coupon itself stays."
              className={DANGER_ACTION_CLASS}
            >
              Remove
            </ConfirmSubmitButton>
          </form>
        </div>
      </div>

      <form action={formAction} className="mt-3 flex flex-col gap-2">
        <input type="hidden" name="id" value={item.id} />
        <textarea
          name="comment"
          required
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          aria-label="Comment"
          className={FIELD_CLASS}
        />
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={!isChanged || isPending}
            className={buttonClass("outline", "sm")}
          >
            {isPending ? "Saving…" : "Save comment"}
          </button>
          {state?.error && (
            <span className="text-xs text-coupon">{state.error}</span>
          )}
          {state?.success && !isChanged && (
            <span className="text-xs text-green-700">Saved</span>
          )}
        </div>
      </form>
    </li>
  );
}
