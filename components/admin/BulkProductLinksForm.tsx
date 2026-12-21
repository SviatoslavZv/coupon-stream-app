"use client";

import { useActionState, useState, useTransition } from "react";
import {
  addProductLinks,
  readProductLinks,
  type AddProductLinksState,
  type ProductLinkPreview,
} from "@/lib/actions/guide-items";
import { MAX_PRODUCT_URLS } from "@/lib/product-urls";
import {
  FIELD_CLASS,
  FORM_SUCCESS_CLASS,
} from "@/components/admin/form-styles";
import { buttonClass, actionClass } from "@/components/ui/button-styles";
import ExternalImage from "@/components/ui/ExternalImage";
import GuideLeaveLink from "@/components/admin/GuideLeaveLink";
import { isHttpsUrl, looksLikeLink, pluralize } from "@/lib/utils";
import { TITLE_LOOKS_LIKE_LINK } from "@/lib/schemas/common";
import { firstNewPosition } from "@/lib/guide-order";

const IMAGE_NOT_LINK =
  "Image URL must be a full link that starts with https://";

/** What is wrong with a product before it is sent: the same rules the server checks */
function draftProblems(draft: DraftProduct): {
  title: string | null;
  image: string | null;
} {
  return {
    title: looksLikeLink(draft.title) ? TITLE_LOOKS_LIKE_LINK : null,
    image:
      draft.imageUrl !== null && !isHttpsUrl(draft.imageUrl.trim())
        ? IMAGE_NOT_LINK
        : null,
  };
}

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

  // Swapped or broken fields block the button, so the mistake is fixed before saving
  const hasProblems = drafts.some((draft) => {
    const problems = draftProblems(draft);
    return problems.title !== null || problems.image !== null;
  });

  // The number each product will have in the guide, the same as after saving,
  // so the forms can be matched with a numbered list before anything is saved
  const startPosition = firstNewPosition(position, count);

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
          className={FIELD_CLASS}
        />
        <button
          type="button"
          onClick={read}
          disabled={isReading || !text.trim()}
          className={buttonClass("outline", "md", "self-start")}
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

            {drafts.map((draft, index) => {
              const fieldProblems = draftProblems(draft);
              return (
                <div
                  key={draft.productUrl}
                  className="flex gap-3 rounded-xl border border-line p-3"
                >
                  {draft.imageUrl ? (
                    <ExternalImage
                      src={draft.imageUrl}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded border border-line object-contain"
                    />
                  ) : (
                    <span className="block h-16 w-16 shrink-0 rounded border border-dashed border-line" />
                  )}
                  <div className="flex flex-1 flex-col gap-2">
                    <p className="font-mono text-[11px] uppercase tracking-wide text-ink/50">
                      <span className="text-sm font-bold text-ink">
                        {startPosition + index}.
                      </span>{" "}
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
                      <p className="text-xs text-amber-700">
                        ⚠ {draft.warning}
                      </p>
                    )}
                    <input
                      value={draft.title}
                      onChange={(e) => update(index, { title: e.target.value })}
                      required
                      placeholder="Product title"
                      aria-label="Title"
                      aria-invalid={fieldProblems.title !== null}
                      className={FIELD_CLASS}
                    />
                    {fieldProblems.title && (
                      <p className="text-xs text-coupon">
                        {fieldProblems.title}
                      </p>
                    )}
                    <input
                      value={draft.imageUrl ?? ""}
                      onChange={(e) =>
                        update(index, { imageUrl: e.target.value || null })
                      }
                      placeholder="https://… photo (optional)"
                      aria-label="Image URL"
                      aria-invalid={fieldProblems.image !== null}
                      className={FIELD_CLASS}
                    />
                    {fieldProblems.image && (
                      <p className="text-xs text-coupon">
                        {fieldProblems.image}
                      </p>
                    )}
                    <textarea
                      rows={2}
                      value={draft.comment}
                      onChange={(e) =>
                        update(index, { comment: e.target.value })
                      }
                      required
                      placeholder="Why this product is worth a look, in one or two sentences."
                      aria-label="Comment"
                      className={FIELD_CLASS}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className={actionClass("danger", "self-start")}
                  >
                    Remove
                  </button>
                </div>
              );
            })}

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
                disabled={isSaving || hasProblems}
                className={buttonClass("primary", "lg")}
              >
                {isSaving
                  ? "Adding…"
                  : `Add ${pluralize(drafts.length, "product")}`}
              </button>
            </div>
          </form>
        )}

        {state?.error && <p className="text-sm text-coupon">{state.error}</p>}
        {state?.added !== undefined && (
          <p className={FORM_SUCCESS_CLASS}>
            Added {state.added} to the guide.
          </p>
        )}
        {state?.kept && state.kept.length > 0 && (
          <ul className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {state.kept.map((product) => (
              <li key={product.productUrl}>
                ⚠ Already in the catalog as &ldquo;{product.savedTitle}&rdquo; —
                kept the saved title. Edit it in Links if needed:{" "}
                <GuideLeaveLink
                  href={product.editHref}
                  className="underline hover:text-coupon"
                >
                  Edit product
                </GuideLeaveLink>
              </li>
            ))}
          </ul>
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
