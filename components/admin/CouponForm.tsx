"use client";

import { useActionState, useState } from "react";
import {
  CATEGORIES,
  GENDERS,
  getSubcategories,
} from "@/lib/constants/taxonomy";
import type { Brand } from "@/lib/brands";
import BrandSelect from "@/components/admin/BrandSelect";
import ActiveCouponsHint from "@/components/admin/ActiveCouponsHint";
import type { AdminCouponRow } from "@/lib/admin-coupons";
import { isCouponExpired } from "@/lib/utils";
import type { FormState } from "@/types";
import { DISCOUNT_LABEL_PRESETS } from "@/lib/constants/coupon-presets";
import {
  COUPON_TEMPLATES,
  buildCouponText,
  type CouponTemplate,
} from "@/lib/coupon-templates";
import {
  FIELD_CLASS,
  LABEL_CLASS,
  FORM_ERROR_CLASS,
  FIELD_ERROR_CLASS,
} from "@/components/admin/form-styles";
import { buttonClass } from "@/components/ui/button-styles";
import ExternalImage from "@/components/ui/ExternalImage";

interface StoreOption {
  id: string;
  name: string;
}

export interface CouponFormValues {
  id?: string;
  storeId?: string;
  type?: string;
  discountLabel?: string;
  title?: string;
  code?: string;
  description?: string;
  startsAt?: string | null;
  expiresAt?: string;
  category?: string | null;
  subcategory?: string | null;
  gender?: string | null;
  brand?: string | null;
  affiliateLink?: string | null;
  imageUrl?: string | null;
}

export default function CouponForm({
  action,
  brands,
  storeOptions,
  initialValues,
  hiddenFields,
  activeCoupons,
}: {
  action: (
    prevState: FormState | null,
    formData: FormData,
  ) => Promise<FormState>;
  /** All brands A to Z, from the database */
  brands: Brand[];
  storeOptions: StoreOption[];
  initialValues?: CouponFormValues;
  hiddenFields?: Record<string, string>;
  /** Coupons of every store; when given, the store's live ones show under the store field */
  activeCoupons?: AdminCouponRow[];
}) {
  const [storeId, setStoreId] = useState(
    initialValues?.storeId ?? storeOptions[0]?.id ?? "",
  );
  const [selectedCategory, setSelectedCategory] = useState(
    initialValues?.category ?? "",
  );

  const [discountLabel, setDiscountLabel] = useState(
    initialValues?.discountLabel ?? "",
  );

  const [code, setCode] = useState(initialValues?.code ?? "");

  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [brand, setBrand] = useState(initialValues?.brand ?? "");
  const [templateError, setTemplateError] = useState<string | null>(null);

  const [imageUrl, setImageUrl] = useState(initialValues?.imageUrl ?? "");
  const showImagePreview = imageUrl.trim().startsWith("https://");

  const [state, formAction, isPending] = useActionState(action, null);

  const subcategories = getSubcategories(selectedCategory);

  /** Fills the title and the description from the label, the store and the brand */
  function applyTemplate(template: CouponTemplate) {
    const storeName =
      storeOptions.find((store) => store.id === storeId)?.name ?? "";
    const result = buildCouponText(template, discountLabel, {
      storeName,
      brand,
    });
    if (!result.ok) {
      setTemplateError(result.error);
      return;
    }
    setTemplateError(null);
    setTitle(result.text.title);
    setDescription(result.text.description);
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {initialValues?.id && (
        <input type="hidden" name="id" value={initialValues.id} />
      )}

      {hiddenFields &&
        Object.entries(hiddenFields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

      {state?.error && <div className={FORM_ERROR_CLASS}>{state.error}</div>}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="storeId" className={LABEL_CLASS}>
            Store
          </label>
          <select
            id="storeId"
            name="storeId"
            required
            value={storeId}
            onChange={(event) => setStoreId(event.target.value)}
            className={FIELD_CLASS}
          >
            {storeOptions.map((store) => (
              <option key={store.id} value={store.id}>
                {store.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="type" className={LABEL_CLASS}>
            Type
          </label>
          <select
            id="type"
            name="type"
            required
            defaultValue={initialValues?.type ?? "code"}
            className={FIELD_CLASS}
          >
            <option value="code">Code</option>
            <option value="sale">Sale</option>
          </select>
        </div>

        {activeCoupons && (
          <div className="col-span-2">
            <ActiveCouponsHint
              coupons={activeCoupons.filter(
                (coupon) =>
                  coupon.storeId === storeId &&
                  !isCouponExpired(coupon.expiresAt),
              )}
            />
          </div>
        )}

        <div>
          <label htmlFor="discountLabel" className={LABEL_CLASS}>
            Discount Label
          </label>
          <input
            id="discountLabel"
            name="discountLabel"
            type="text"
            required
            placeholder="25% OFF"
            list="discount-label-options"
            autoComplete="off"
            value={discountLabel}
            onChange={(e) => setDiscountLabel(e.target.value)}
            className={FIELD_CLASS}
          />
          <datalist id="discount-label-options">
            {DISCOUNT_LABEL_PRESETS.map((preset) => (
              <option key={preset} value={preset} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="code" className={LABEL_CLASS}>
            Code (optional)
          </label>
          <input
            id="code"
            name="code"
            type="text"
            placeholder="NIKE20"
            value={code}
            // Kept exactly as typed: some stores check the case of a code
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="none"
            className={FIELD_CLASS}
          />
          <p className="mt-1 text-xs text-ink/50">
            Exactly as the store gives it, capitals included.
          </p>
        </div>
        <div className="col-span-2">
          <label htmlFor="title" className={LABEL_CLASS}>
            Title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            placeholder="25% Off Select Styles"
            autoComplete="off"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={FIELD_CLASS}
          />
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <span className="text-xs text-ink/50">Templates:</span>
            {COUPON_TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => applyTemplate(template)}
                className="rounded-full border border-line px-2 py-0.5 text-xs text-ink/80 transition hover:border-coupon hover:text-coupon"
              >
                {template.name}
              </button>
            ))}
          </div>
          {templateError && (
            <p className={FIELD_ERROR_CLASS}>{templateError}</p>
          )}
        </div>

        <div className="col-span-2">
          <label htmlFor="description" className={LABEL_CLASS}>
            Description
          </label>
          <textarea
            id="description"
            name="description"
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        <div>
          <label htmlFor="startsAt" className={LABEL_CLASS}>
            Starts At (optional)
          </label>
          <input
            id="startsAt"
            name="startsAt"
            type="date"
            defaultValue={initialValues?.startsAt ?? ""}
            className={FIELD_CLASS}
          />
          <p className="mt-1 text-xs text-ink/50">
            Empty: live at once. A date: hidden until that day.
          </p>
        </div>

        <div>
          <label htmlFor="expiresAt" className={LABEL_CLASS}>
            Expires At
          </label>
          <input
            id="expiresAt"
            name="expiresAt"
            type="date"
            required
            defaultValue={initialValues?.expiresAt}
            className={FIELD_CLASS}
          />
        </div>

        <div className="col-span-2">
          <label htmlFor="affiliateLink" className={LABEL_CLASS}>
            Affiliate Link (optional — overrides store`s default link)
          </label>
          <input
            id="affiliateLink"
            name="affiliateLink"
            type="text"
            placeholder="https://www.example.com/click-..."
            defaultValue={initialValues?.affiliateLink ?? ""}
            className={FIELD_CLASS}
          />
        </div>

        <div className="col-span-2">
          <label htmlFor="imageUrl" className={LABEL_CLASS}>
            Image URL (optional — product photo for guides and the store page)
          </label>
          <input
            id="imageUrl"
            name="imageUrl"
            type="text"
            placeholder="https://cdn.shopify.com/…"
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            className={FIELD_CLASS}
          />
          {showImagePreview && (
            <ExternalImage
              src={imageUrl.trim()}
              alt="Preview"
              className="mt-2 h-24 w-24 rounded-lg border border-line object-contain"
            />
          )}
        </div>
      </div>

      <div className="border-t border-line pt-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink/40">
          Filters (optional)
        </p>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="category" className={LABEL_CLASS}>
              Category
            </label>
            <select
              id="category"
              name="category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className={FIELD_CLASS}
            >
              <option value="">None</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="subcategory" className={LABEL_CLASS}>
              Subcategory
            </label>
            <select
              id="subcategory"
              name="subcategory"
              defaultValue={initialValues?.subcategory ?? ""}
              disabled={subcategories.length === 0}
              className={`${FIELD_CLASS} disabled:bg-paper disabled:text-ink/30`}
            >
              <option value="">None</option>
              {subcategories.map((sub) => (
                <option key={sub.slug} value={sub.slug}>
                  {sub.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="gender" className={LABEL_CLASS}>
              Gender
            </label>
            <select
              id="gender"
              name="gender"
              defaultValue={initialValues?.gender ?? ""}
              className={FIELD_CLASS}
            >
              <option value="">None</option>
              {GENDERS.map((g) => (
                <option key={g.slug} value={g.slug}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="brand" className={LABEL_CLASS}>
              Brand
            </label>
            <BrandSelect
              brands={brands}
              value={brand}
              onChange={setBrand}
              className={FIELD_CLASS}
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className={buttonClass("primary", "lg", "self-start")}
      >
        {isPending
          ? "Saving…"
          : initialValues?.id
            ? "Save Changes"
            : "Create Coupon"}
      </button>
    </form>
  );
}
