// lib/click-target.test.ts

import { describe, expect, it } from "vitest";
import {
  bannerClickPath,
  couponClickPath,
  linkClickPath,
  readClickTarget,
} from "@/lib/click-target";

const ID = "0b8c1b9e-2f4d-4a51-9c3e-7d6a5b4c3d2e";

function targetOf(path: string) {
  return readClickTarget(
    new URL(path, "https://www.couponcreek.com").searchParams,
  );
}

describe("click paths and targets", () => {
  it("reads back a coupon click", () => {
    expect(targetOf(couponClickPath("bloomingdales", ID))).toEqual({
      kind: "coupon",
      couponId: ID,
    });
  });

  it("reads back a guide product click with its guide", () => {
    expect(
      targetOf(
        linkClickPath("rainbow-shops", ID, "plus-size-clothing-on-sale"),
      ),
    ).toEqual({
      kind: "link",
      linkId: ID,
      guideSlug: "plus-size-clothing-on-sale",
    });
  });

  it("reads back a banner click", () => {
    expect(targetOf(bannerClickPath("bruno-marc"))).toEqual({ kind: "banner" });
  });

  it("falls back to the store's own link for anything unclear", () => {
    expect(targetOf("/api/go/x?coupon=abc")).toEqual({
      kind: "coupon",
      couponId: null,
    });
    expect(targetOf("/api/go/x")).toEqual({ kind: "coupon", couponId: null });
    expect(targetOf(`/api/go/x?link=${ID}&guide=Bad%20Slug`)).toEqual({
      kind: "link",
      linkId: ID,
      guideSlug: null,
    });
  });
});
