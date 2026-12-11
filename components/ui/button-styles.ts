// components/ui/button-styles.ts

// One source of truth for button-shaped links and buttons, on the site and in the admin.
// A colour or size change is made here and reaches every button at once.

const BASE_CLASS =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full transition disabled:opacity-50";

const VARIANT_CLASSES = {
  /** The main action: Get Deal, Save, Add. */
  primary: "bg-coupon-dark font-bold text-white hover:bg-coupon",
  /** A strong secondary action: Filter, Sign in, a second "add" button. */
  dark: "bg-ink font-semibold text-white hover:bg-ink/90",
  /** A quiet action next to a main one: Cancel, Back, Share, Fetch. */
  outline:
    "border border-line bg-white font-semibold text-ink hover:border-coupon hover:text-coupon-dark",
} as const;

const SIZE_CLASSES = {
  /** Inside tables, cards and next to form fields. */
  sm: "px-3 py-1.5 text-xs",
  /** The default. */
  md: "px-5 py-2 text-sm",
  /** A form's submit button and the call to action on a product card. */
  lg: "px-5 py-2.5 text-sm",
} as const;

export type ButtonVariant = keyof typeof VARIANT_CLASSES;
export type ButtonSize = keyof typeof SIZE_CLASSES;

/**
 * Classes for a button or a link that looks like one.
 * `extra` is for layout only (margins, self-start, shrink-0, cursor):
 * colours, padding and text size come from the variant and the size.
 */
export function buttonClass(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  extra = "",
): string {
  return [BASE_CLASS, VARIANT_CLASSES[variant], SIZE_CLASSES[size], extra]
    .filter(Boolean)
    .join(" ");
}

/** A small text action in a table row or next to an item: Edit, Duplicate, Move, Change. */
export const QUIET_ACTION_CLASS =
  "text-xs font-medium text-ink/60 transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-30";

/** A small text action that removes or ends something: Delete, Remove, Expire now. */
export const DANGER_ACTION_CLASS =
  "text-xs font-medium text-coupon transition hover:text-coupon/70 disabled:opacity-50";

/** A filter chip: one of several options, the chosen one filled. */
export function chipClass(active: boolean, extra = ""): string {
  const state = active
    ? "border-coupon-dark bg-coupon-dark text-white"
    : "border-line text-ink/70 hover:border-ink";
  return [
    "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition disabled:opacity-60",
    state,
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}
