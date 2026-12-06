"use client";

import { useActionState, useState } from "react";
import type { Brand } from "@/lib/brands";
import BrandSelect from "@/components/admin/BrandSelect";
import { replaceBrandPrefix } from "@/lib/product-title";
import type { FormState } from "@/types";

interface GuideOption {
  id: string;
  title: string;
  isPublished: boolean;
  itemCount: number;
}

const FIELD_CLASS =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-coupon focus:outline-none";
const LABEL_CLASS = "mb-1 block text-sm font-medium text-ink";

export default function AmazonLinkForm({
  action,
  brands,
  guideOptions,
  initialValues,
  hiddenFields,
}: {
  action: (
    prevState: FormState | null,
    formData: FormData,
  ) => Promise<FormState>;
  /** All brands A to Z, from the database */
  brands: Brand[];
  guideOptions: GuideOption[];
  initialValues: { title: string; brand: string | null; guideId?: string };
  hiddenFields: Record<string, string>;
}) {
  const [state, formAction, isPending] = useActionState(action, null);
  const [title, setTitle] = useState(initialValues.title);
  const [brand, setBrand] = useState(initialValues.brand ?? "");
  const [guideId, setGuideId] = useState(initialValues.guideId ?? "");
  const [comment, setComment] = useState("");
  const [position, setPosition] = useState("");
  const selectedGuide = guideOptions.find((option) => option.id === guideId);

  // The title starts with the brand, so a new brand replaces the old one in it
  function changeBrand(next: string) {
    setTitle((current) => replaceBrandPrefix(current, brand, next));
    setBrand(next);
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {Object.entries(hiddenFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      {state?.error && (
        <div className="rounded-lg border border-coupon bg-coupon/5 px-3 py-2 text-sm text-coupon">
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="title" className={LABEL_CLASS}>
          Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <label htmlFor="brand" className={LABEL_CLASS}>
          Brand
        </label>
        <BrandSelect
          brands={brands}
          value={brand}
          onChange={changeBrand}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <label htmlFor="guideId" className={LABEL_CLASS}>
          Add to guide
        </label>
        <select
          id="guideId"
          name="guideId"
          value={guideId}
          onChange={(e) => setGuideId(e.target.value)}
          className={FIELD_CLASS}
        >
          <option value="">Catalog only (no guide)</option>
          {guideOptions.map((guide) => (
            <option key={guide.id} value={guide.id}>
              {guide.title} · {guide.itemCount} items
              {guide.isPublished ? "" : " (draft)"}
            </option>
          ))}
        </select>
      </div>

      {selectedGuide && (
        <div>
          <label htmlFor="position" className={LABEL_CLASS}>
            Position in the guide
          </label>
          <input
            id="position"
            name="position"
            type="number"
            min={1}
            max={selectedGuide.itemCount + 1}
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            placeholder={`Empty = at the end (${selectedGuide.itemCount + 1})`}
            className={FIELD_CLASS}
          />
          <p className="mt-1 text-xs text-ink/60">
            1 puts the product first; the items below move down by one.
          </p>
        </div>
      )}

      {guideId && (
        <div>
          <label htmlFor="comment" className={LABEL_CLASS}>
            Comment in the guide
          </label>
          <textarea
            id="comment"
            name="comment"
            required
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Why this product is worth a look, in one or two sentences."
            className={FIELD_CLASS}
          />
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded-full bg-coupon-dark px-5 py-2.5 text-sm font-bold text-white transition hover:bg-coupon disabled:opacity-50"
      >
        {isPending ? "Saving…" : guideId ? "Add to guide" : "Add to catalog"}
      </button>
    </form>
  );
}
