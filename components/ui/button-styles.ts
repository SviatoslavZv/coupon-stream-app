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

// Small rounded labels ("pills"): a pale fill with dark text of the same colour.
const PILL_BASE_CLASS =
  "inline-flex w-fit items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium";

const PILL_TONE_CLASS = {
  teal: "bg-teal-50 text-teal-800",
  green: "bg-green-50 text-green-800",
  blue: "bg-blue-50 text-blue-800",
  violet: "bg-violet-50 text-violet-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-50 text-red-800",
  gray: "bg-ink/5 text-ink/70",
} as const;

export type PillTone = keyof typeof PILL_TONE_CLASS;

/** A status label: Active, Expired, Starts …, Published, Draft. */
export function pillClass(tone: PillTone, extra = ""): string {
  return [PILL_BASE_CLASS, PILL_TONE_CLASS[tone], extra]
    .filter(Boolean)
    .join(" ");
}

/**
 * Small actions in table rows and lists. The colour says what kind of action it is,
 * the same everywhere in the admin:
 * check — look at the store · verify — confirm · edit — open and change ·
 * copy — duplicate · timing — start date · danger — end or remove · neutral — move, change choice.
 */
const ACTION_TONE = {
  check: "teal",
  verify: "green",
  edit: "blue",
  copy: "violet",
  timing: "amber",
  danger: "red",
  neutral: "gray",
} as const satisfies Record<string, PillTone>;

export type ActionKind = keyof typeof ACTION_TONE;

export function actionClass(kind: ActionKind, extra = ""): string {
  return pillClass(
    ACTION_TONE[kind],
    [
      "cursor-pointer transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40",
      extra,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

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
