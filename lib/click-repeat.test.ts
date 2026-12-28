import { describe, expect, it } from "vitest";
import { markRepeatClick, repeatCookieName } from "@/lib/click-repeat";

const COUPON = "0b6f1c1e-4a2d-4c1e-9f1a-2b3c4d5e6f70";

describe("repeatCookieName", () => {
  it("names one cookie per thing clicked", () => {
    expect(repeatCookieName("nike", { kind: "coupon", couponId: COUPON })).toBe(
      `cc_go_c_${COUPON}`,
    );
    expect(
      repeatCookieName("nike", {
        kind: "link",
        linkId: COUPON,
        guideSlug: "gifts",
      }),
    ).toBe(`cc_go_l_${COUPON}`);
    expect(repeatCookieName("nike", { kind: "banner" })).toBe("cc_go_b_nike");
    expect(repeatCookieName("nike", { kind: "coupon", couponId: null })).toBe(
      "cc_go_c_nike",
    );
  });

  it("keeps only the characters a cookie name allows", () => {
    expect(repeatCookieName("Bad Slug;=x", { kind: "banner" })).toBe(
      "cc_go_b_badslugx",
    );
  });
});

describe("markRepeatClick", () => {
  it("turns only a person's click into a repeat", () => {
    expect(markRepeatClick("human", true)).toBe("repeat");
    expect(markRepeatClick("human", false)).toBe("human");
    expect(markRepeatClick("admin", true)).toBe("admin");
    expect(markRepeatClick("bot", true)).toBe("bot");
  });
});
