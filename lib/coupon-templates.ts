// lib/coupon-templates.ts

/** A discount label we can put into words: "25% OFF", "UP TO 60% OFF", "EXTRA 20% OFF", "$25 OFF" */
interface Discount {
  /** For the title: "25% Off", "Up to 60% Off", "Extra 20% Off", "$25 Off" */
  title: string;
  /** For a sentence after "Save": "25%", "up to 60%", "an extra 20%", "$25" */
  amount: string;
}

const LABEL_PATTERN = /^(up to\s+|extra\s+)?(\d{1,2}%|\$\d[\d,]*)\s+off$/i;

/** Reads a discount label, or null when it is not a plain "X% / $X OFF" label */
export function readDiscountLabel(label: string): Discount | null {
  const match = label.trim().match(LABEL_PATTERN);
  if (!match) return null;

  const value = match[2];
  const prefix = match[1]?.trim().toLowerCase();
  if (prefix === "up to") {
    return { title: `Up to ${value} Off`, amount: `up to ${value}` };
  }
  if (prefix === "extra") {
    return { title: `Extra ${value} Off`, amount: `an extra ${value}` };
  }
  return { title: `${value} Off`, amount: value };
}

/** What a template needs besides the discount label */
export interface TemplateContext {
  storeName: string;
  brand: string;
}

export interface CouponText {
  title: string;
  description: string;
}

/** One way to word an offer. No codes and no dates: our rules keep them out of the text */
export interface CouponTemplate {
  id: string;
  /** The button text */
  name: string;
  needsBrand: boolean;
  build: (discount: Discount, context: TemplateContext) => CouponText;
}

export const COUPON_TEMPLATES: readonly CouponTemplate[] = [
  {
    id: "sitewide",
    name: "Sitewide",
    needsBrand: false,
    build: (discount, { storeName }) => ({
      title: `${discount.title} Sitewide`,
      description: `Save ${discount.amount} sitewide at ${storeName}.`,
    }),
  },
  {
    id: "select-styles",
    name: "Select styles",
    needsBrand: false,
    build: (discount, { storeName }) => ({
      title: `${discount.title} Select Styles`,
      description: `Save ${discount.amount} on select styles at ${storeName}.`,
    }),
  },
  {
    id: "sale-styles",
    name: "Sale styles",
    needsBrand: false,
    build: (discount, { storeName }) => ({
      title: `${discount.title} Sale Styles`,
      description: `Save ${discount.amount} on sale styles at ${storeName}.`,
    }),
  },
  {
    id: "your-order",
    name: "Your order",
    needsBrand: false,
    build: (discount, { storeName }) => ({
      title: `${discount.title} Your Order`,
      description: `Save ${discount.amount} on your order at ${storeName}.`,
    }),
  },
  {
    id: "brand",
    name: "Brand at store",
    needsBrand: true,
    build: (discount, { storeName, brand }) => ({
      title: `${brand}: ${discount.title} Select Styles`,
      description: `Save ${discount.amount} on select ${brand} styles at ${storeName}.`,
    }),
  },
];

/** Title and description from a template, or an error to show next to the buttons */
export function buildCouponText(
  template: CouponTemplate,
  discountLabel: string,
  context: TemplateContext,
): { ok: true; text: CouponText } | { ok: false; error: string } {
  const discount = readDiscountLabel(discountLabel);
  if (!discount) {
    return {
      ok: false,
      error:
        "Templates need a label like 25% OFF, UP TO 60% OFF, EXTRA 20% OFF or $25 OFF.",
    };
  }
  if (!context.storeName) {
    return { ok: false, error: "Choose the store first." };
  }
  if (template.needsBrand && !context.brand) {
    return { ok: false, error: "Choose the brand first." };
  }
  return { ok: true, text: template.build(discount, context) };
}
