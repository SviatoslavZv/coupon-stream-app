"use client";

import { useActionState } from "react";
import { checkPinPhotos } from "@/lib/actions/pins";
import { actionClass } from "@/components/ui/button-styles";

/** Fewer photos than this make a thin collage: worth choosing items by hand */
const FEW_PHOTOS = 2;

/** "Check photos" for one guide: run on request, it downloads up to 8 photos. */
export default function PinPhotoCheck({ slug }: { slug: string }) {
  const [state, formAction, isPending] = useActionState(checkPinPhotos, null);

  return (
    <form action={formAction} className="flex flex-col gap-1 text-xs">
      <input type="hidden" name="slug" value={slug} />
      <button
        type="submit"
        disabled={isPending}
        className={`${actionClass("neutral")} self-start`}
      >
        {isPending ? "Checking…" : "Check photos"}
      </button>

      {state?.error && <p className="text-coupon">{state.error}</p>}

      {state?.loaded !== undefined && (
        <div
          className={
            state.loaded < FEW_PHOTOS
              ? "rounded border border-amber-300 bg-amber-50 px-2 py-1 text-amber-800"
              : "text-ink/70"
          }
        >
          <p>
            Photos loaded: {state.loaded} of {state.wanted}
            {state.loaded < FEW_PHOTOS &&
              " — few photos: pick items with ?items="}
          </p>
          {state.loadedItems && state.loadedItems.length > 0 && (
            <p>Loaded: items {state.loadedItems.join(", ")}</p>
          )}
          {state.failed && state.failed.length > 0 && (
            <p>
              Not loaded:{" "}
              {state.failed
                .map((item) => `#${item.position} ${item.store}`)
                .join(", ")}
            </p>
          )}
        </div>
      )}
    </form>
  );
}
