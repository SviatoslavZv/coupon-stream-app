"use client";

import { useActionState, useState, useTransition } from "react";
import {
  addProductLinks,
  readProductLinks,
  type AddProductLinksState,
  type ProductLinkPreview,
} from "@/lib/actions/guide-items";
import { MAX_PRODUCT_URLS } from "@/lib/product-urls";

const INPUT_CLASS =
  "w-full rounded-lg border border-line px-3 py-2 text-sm text-ink focus:border-coupon focus:outline-none";

/** A read product the admin is checking before it goes into the guide */
interface DraftProduct {
  productUrl: string;
  storeId: string;
  storeName: string;
  title: string;
  imageUrl: string | null;
  warning: string | null;
  comment: string;
}

function toDraft(preview: ProductLinkPreview): DraftProduct | null {
  if (!preview.ok) return null;
  return { ...preview, comment: "" };
}

export default function BulkProductLinksForm({
  guideId,
  count,
}: {
  guideId: string;
  /** Items already in the guide */
  count: number;
}) {
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<DraftProduct[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [position, setPosition] = useState("");
  const [isReading, startReading] = useTransition();

  // After a save, keep only the products that failed, so they can be fixed and sent again
  async function submit(
    prevState: AddProductLinksState | null,
    formData: FormData,
  ): Promise<AddProductLinksState> {
    const result = await addProductLinks(prevState, formData);
    if (!result.error) {
      const failed = new Set(
        (result.failures ?? []).map((line) => line.split(": ")[0]),
      );
      setDrafts((current) =>
        current.filter((draft) => failed.has(draft.productUrl)),
      );
      setText("");
    }
    return result;
  }
  const [state, formAction, isSaving] = useActionState(submit, null);

  function read() {
    startReading(async () => {
      const result = await readProductLinks(text);
      setDrafts(
        result.previews
          .map(toDraft)
          .filter((draft): draft is DraftProduct => draft !== null),
      );
      setProblems([
        ...result.previews.flatMap((preview) =>
          preview.ok ? [] : [`${preview.productUrl}: ${preview.error}`],
        ),
        ...result.skipped.map((piece) => `"${piece}" is not an https address`),
        ...(result.overLimit > 0
          ? [
              `${result.overLimit} more addresses skipped: up to ${MAX_PRODUCT_URLS} at a time`,
            ]
          : []),
      ]);
    });
  }

  function update(index: number, changes: Partial<DraftProduct>) {
    setDrafts((current) =>
      current.map((draft, i) =>
        i === index ? { ...draft, ...changes } : draft,
      ),
    );
  }

  function remove(index: number) {
    setDrafts((current) => current.filter((_, i) => i !== index));
  }

  const payload = JSON.stringify(
    drafts.map(({ storeId, productUrl, title, imageUrl, comment }) => ({
      storeId,
      productUrl,
      title,
      imageUrl,
      comment,
    })),
  );

  return (
    <details className="mt-6 rounded-2xl border border-line bg-white p-4">
      <summary className="cursor-pointer text-sm font-semibold text-ink">
        Add products from links
      </summary>

      <div className="mt-4 flex flex-col gap-3">
        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Product pages from our stores, one per line (up to ${MAX_PRODUCT_URLS})`}
          aria-label="Product links"
          className={INPUT_CLASS}
        />
        <button
          type="button"
          onClick={read}
          disabled={isReading || !text.trim()}
          className="self-start rounded-full border border-line px-4 py-1.5 text-sm font-medium text-ink transition hover:border-coupon hover:text-coupon disabled:opacity-40"
        >
          {isReading ? "Reading pages…" : "Read links"}
        </button>

        {problems.length > 0 && (
          <ul className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {problems.map((problem) => (
              <li key={problem}>⚠ {problem}</li>
            ))}
          </ul>
        )}

        {drafts.length > 0 && (
          <form action={formAction} className="flex flex-col gap-3">
            <input type="hidden" name="guideId" value={guideId} />
            <input type="hidden" name="items" value={payload} />

            {drafts.map((draft, index) => (
              <div
                key={draft.productUrl}
                className="flex gap-3 rounded-xl border border-line p-3"
              >
                {draft.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- any store's picture, outside next/image domains
                  <img
                    src={draft.imageUrl}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded border border-line object-contain"
                  />
                ) : (
                  <span className="block h-16 w-16 shrink-0 rounded border border-dashed border-line" />
                )}
                <div className="flex flex-1 flex-col gap-2">
                  <p className="font-mono text-[11px] uppercase tracking-wide text-ink/50">
                    {draft.storeName} ·{" "}
                    <a
                      href={draft.productUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-coupon"
                    >
                      page ↗
                    </a>
                  </p>
                  {draft.warning && (
                    <p className="text-xs text-amber-700">⚠ {draft.warning}</p>
                  )}
                  <input
                    value={draft.title}
                    onChange={(e) => update(index, { title: e.target.value })}
                    required
                    placeholder="Product title"
                    aria-label="Title"
                    className={INPUT_CLASS}
                  />
                  <input
                    value={draft.imageUrl ?? ""}
                    onChange={(e) =>
                      update(index, { imageUrl: e.target.value || null })
                    }
                    placeholder="https://… photo (optional)"
                    aria-label="Image URL"
                    className={INPUT_CLASS}
                  />
                  <textarea
                    rows={2}
                    value={draft.comment}
                    onChange={(e) => update(index, { comment: e.target.value })}
                    required
                    placeholder="Why this product is worth a look, in one or two sentences."
                    aria-label="Comment"
                    className={INPUT_CLASS}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="self-start text-xs font-medium text-coupon hover:text-coupon/70"
                >
                  Remove
                </button>
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-3">
              <input
                name="position"
                type="number"
                min={1}
                max={count + 1}
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder={`At the end (${count + 1})`}
                aria-label="Position of the first product"
                className="w-40 rounded-lg border border-line px-3 py-2 text-sm text-ink focus:border-coupon focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-full bg-coupon-dark px-5 py-2 text-sm font-bold text-white transition hover:bg-coupon disabled:opacity-50"
              >
                {isSaving
                  ? "Adding…"
                  : `Add ${drafts.length} ${drafts.length === 1 ? "product" : "products"}`}
              </button>
            </div>
          </form>
        )}

        {state?.error && <p className="text-sm text-coupon">{state.error}</p>}
        {state?.added !== undefined && (
          <p className="text-sm text-green-700">
            Added {state.added} to the guide.
          </p>
        )}
        {state?.failures && state.failures.length > 0 && (
          <ul className="text-xs text-coupon">
            {state.failures.map((failure) => (
              <li key={failure}>✗ {failure}</li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
