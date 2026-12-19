// lib/constants/admin.test.ts

import { describe, expect, it } from "vitest";
import {
  ADMIN_ROUTES,
  safeShopLinkReturnTo,
  shopLinkEditFromGuide,
} from "@/lib/constants/admin";

const GUIDE_ID = "f38b0987-4333-4c22-a88a-84561654c052";
const LINK_ID = "0b8c1b9e-2f4d-4a51-9c3e-7d6a5b4c3d2e";

describe("safeShopLinkReturnTo", () => {
  it("goes back to the guide editor the admin came from", () => {
    expect(safeShopLinkReturnTo(ADMIN_ROUTES.guideEdit(GUIDE_ID))).toBe(
      ADMIN_ROUTES.guideEdit(GUIDE_ID),
    );
  });

  it("keeps the links list with its filters", () => {
    const list = `${ADMIN_ROUTES.shopLinks}?store=abc`;
    expect(safeShopLinkReturnTo(list)).toBe(list);
  });

  it("falls back to the links list for anything else", () => {
    for (const value of [
      "https://evil.example/admin/guides",
      `${ADMIN_ROUTES.guideEdit(GUIDE_ID)}?x=1`,
      `${ADMIN_ROUTES.guides}/not-an-id/edit`,
      ADMIN_ROUTES.coupons,
      null,
    ]) {
      expect(safeShopLinkReturnTo(value)).toBe(ADMIN_ROUTES.shopLinks);
    }
  });
});

describe("shopLinkEditFromGuide", () => {
  it("opens the link and carries the way back to the guide", () => {
    const href = shopLinkEditFromGuide(LINK_ID, GUIDE_ID);
    const url = new URL(href, "https://couponcreek.com");
    expect(url.pathname).toBe(ADMIN_ROUTES.shopLinkEdit(LINK_ID));
    expect(safeShopLinkReturnTo(url.searchParams.get("returnTo"))).toBe(
      ADMIN_ROUTES.guideEdit(GUIDE_ID),
    );
  });
});
