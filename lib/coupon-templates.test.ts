// lib/coupon-templates.test.ts

import { describe, expect, it } from "vitest";
import {
  COUPON_TEMPLATES,
  buildCouponText,
  readDiscountLabel,
} from "@/lib/coupon-templates";

function template(id: string) {
  const found = COUPON_TEMPLATES.find((item) => item.id === id);
  if (!found) throw new Error(`No template ${id}`);
  return found;
}

describe("readDiscountLabel", () => {
  it.each([
    ["25% OFF", "25% Off", "25%"],
    ["UP TO 60% OFF", "Up to 60% Off", "up to 60%"],
    ["EXTRA 20% OFF", "Extra 20% Off", "an extra 20%"],
    ["$25 OFF", "$25 Off", "$25"],
    ["up to $150 off", "Up to $150 Off", "up to $150"],
  ])("%s → %s / %s", (label, title, amount) => {
    expect(readDiscountLabel(label)).toEqual({ title, amount });
  });

  it.each(["FREE SHIPPING", "BOGO 50% OFF", "From $49", ""])(
    "%s is not a plain discount",
    (label) => {
      expect(readDiscountLabel(label)).toBeNull();
    },
  );
});

describe("buildCouponText", () => {
  const CONTEXT = { storeName: "Famous Footwear", brand: "Converse" };

  it("words a brand offer the way our Famous Footwear coupons read", () => {
    expect(
      buildCouponText(template("brand"), "UP TO 25% OFF", CONTEXT),
    ).toEqual({
      ok: true,
      text: {
        title: "Converse: Up to 25% Off Select Styles",
        description:
          "Save up to 25% on select Converse styles at Famous Footwear.",
      },
    });
  });

  it("words a sitewide offer", () => {
    expect(buildCouponText(template("sitewide"), "30% OFF", CONTEXT)).toEqual({
      ok: true,
      text: {
        title: "30% Off Sitewide",
        description: "Save 30% sitewide at Famous Footwear.",
      },
    });
  });

  it("asks for a brand when the template needs one", () => {
    const result = buildCouponText(template("brand"), "25% OFF", {
      storeName: "Famous Footwear",
      brand: "",
    });
    expect(result).toEqual({ ok: false, error: "Choose the brand first." });
  });

  it("refuses labels it cannot put into words", () => {
    expect(
      buildCouponText(template("sitewide"), "FREE SHIPPING", CONTEXT).ok,
    ).toBe(false);
  });

  it("never puts a code or a date into the text", () => {
    for (const item of COUPON_TEMPLATES) {
      const result = buildCouponText(item, "EXTRA 20% OFF", CONTEXT);
      if (!result.ok) throw new Error(result.error);
      const text = `${result.text.title} ${result.text.description}`;
      expect(text).not.toMatch(/\bcode\b|\d{4}-\d{2}-\d{2}|\bends?\b/i);
    }
  });
});
