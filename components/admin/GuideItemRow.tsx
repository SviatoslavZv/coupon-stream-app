"use client";

import { useActionState, useEffect, useState } from "react";
import {
  moveGuideItem,
  removeGuideItem,
  updateGuideItemComment,
} from "@/lib/actions/guide-items";
import { GUIDE_ITEM_SOURCE_LABELS } from "@/lib/constants/guides";
import type { AdminDetailTone, AdminGuideItem } from "@/lib/admin-guides";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { FIELD_CLASS } from "@/components/admin/form-styles";
import { actionClass } from "@/components/ui/button-styles";
import CheckLinkAnchor from "@/components/admin/CheckLinkAnchor";
import { useGuideEditor } from "@/components/admin/GuideEditorContext";
import GuideLeaveLink from "@/components/admin/GuideLeaveLink";
import { shopLinkEditFromGuide } from "@/lib/constants/admin";

const DETAIL_TONE_CLASS: Record<AdminDetailTone, string> = {
  success: "text-green-700",
  warning: "text-amber-700",
  danger: "text-coupon",
};

export default function GuideItemRow({
  guideId,
  item,
  position,
  count,
  isFirst,
  isLast,
}: {
  guideId: string;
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

  // One action for ↑, ↓ and "Move": it answers with an error or the new position
  const [moveState, moveAction, isMovingThis] = useActionState(
    moveGuideItem,
    null,
  );
  const { isMoving, reportMoving, reportUnsavedComment } = useGuideEditor();

  // While this item moves, every row's move buttons are locked; the lock ends
  // only when the page shows the new order, so the next move sees fresh numbers
  useEffect(() => {
    if (!isMovingThis) return;
    return reportMoving(item.id);
  }, [isMovingThis, item.id, reportMoving]);

  // A changed comment counts as unsaved until it is saved or typed back
  useEffect(() => {
    if (!isChanged) return;
    return reportUnsavedComment(item.id);
  }, [isChanged, item.id, reportUnsavedComment]);

  // "Moved to N" only while N is still true: other moves can shift this item later
  const isMovedHere = moveState?.position === position;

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
          {item.source === "shop_link" && item.targetId && (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink/60">
              <GuideLeaveLink
                href={shopLinkEditFromGuide(item.targetId, guideId)}
                className={actionClass("edit")}
              >
                Edit product
              </GuideLeaveLink>
              Title and image are shared by every guide that uses this product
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
          <form action={moveAction} className="flex items-center gap-2">
            <input type="hidden" name="id" value={item.id} />
            <button
              type="submit"
              name="direction"
              value="up"
              disabled={isFirst || isMoving}
              aria-label="Move up"
              className={actionClass("neutral")}
            >
              ↑
            </button>
            <button
              type="submit"
              name="direction"
              value="down"
              disabled={isLast || isMoving}
              aria-label="Move down"
              className={actionClass("neutral")}
            >
              ↓
            </button>
          </form>

          <form action={moveAction} className="flex items-center gap-1">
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
            <button
              type="submit"
              disabled={isMoving}
              className={actionClass("neutral")}
            >
              {isMovingThis ? "Moving…" : "Move"}
            </button>
          </form>

          <form action={removeGuideItem}>
            <input type="hidden" name="id" value={item.id} />
            <ConfirmSubmitButton
              message="Remove this item from the guide? The link or coupon itself stays."
              className={actionClass("danger")}
            >
              Remove
            </ConfirmSubmitButton>
          </form>
        </div>
      </div>

      {moveState?.error && (
        <p role="alert" className="mt-2 text-xs text-coupon">
          {moveState.error}
        </p>
      )}
      {isMovedHere && (
        <p className="mt-2 text-xs text-green-700">Moved to {position}</p>
      )}

      <form action={formAction} className="mt-3 flex flex-col gap-2">
        <input type="hidden" name="id" value={item.id} />
        <textarea
          name="comment"
          required
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          aria-label="Comment"
          className={`${FIELD_CLASS} ${isChanged ? "ring-2 ring-amber-400" : ""}`}
        />
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={!isChanged || isPending}
            className={actionClass("edit")}
          >
            {isPending ? "Saving…" : "Save comment"}
          </button>
          {isChanged && !isPending && (
            <span className="text-xs text-amber-700">Not saved yet</span>
          )}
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
