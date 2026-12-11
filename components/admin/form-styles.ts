// components/admin/form-styles.ts

// Tailwind classes shared by the admin forms, so every field looks the same
// and a style change is made in one place.

/** Text inputs, selects and textareas. Add extra classes after it when needed. */
export const FIELD_CLASS =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-coupon focus:outline-none";

/** The label above a field. */
export const LABEL_CLASS = "mb-1 block text-sm font-medium text-ink";

/** The red box with a form-level error message, shown above the fields. */
export const FORM_ERROR_CLASS =
  "rounded-lg border border-coupon bg-coupon/5 px-3 py-2 text-sm text-coupon";

/** A short error under one field. */
export const FIELD_ERROR_CLASS = "mt-1 text-xs text-coupon";

/** A checkbox with its label on one line. */
export const CHECKBOX_LABEL_CLASS = "flex items-center gap-2 text-sm text-ink";

/** The green line after a successful save inside a form. */
export const FORM_SUCCESS_CLASS = "text-sm text-green-700";
