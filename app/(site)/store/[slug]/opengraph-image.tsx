import { ImageResponse } from "next/og";
import { getStoreWithCoupons } from "@/lib/coupons";
import { isCouponExpired, pluralize } from "@/lib/utils";
import { bestDiscountLabel } from "@/lib/discount-rank";
import { OG_COLORS, OG_FONT_FAMILY } from "@/lib/constants/og";
import { loadOgFonts } from "@/lib/og-fonts";

export const alt = "Store coupons — CouponCreek";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";
// A day: the picture shows no dates, and any admin save redraws it at once (revalidateSite).
// Drawing a PNG is the heaviest thing the site does, so it should happen rarely.
export const revalidate = 86400;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getStoreWithCoupons(slug);

  const storeName = result?.store.name ?? "Store";
  // The store page also lists recently expired coupons; the share image counts only live ones
  // (coupons that have not started yet never reach this list)
  const liveCoupons = (result?.coupons ?? []).filter(
    (coupon) => !isCouponExpired(coupon.expiresAt),
  );
  const offerCount = liveCoupons.length;
  const bestOffer = bestDiscountLabel(
    liveCoupons.map((coupon) => coupon.discountLabel),
  );

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: OG_COLORS.cream,
        fontFamily: OG_FONT_FAMILY,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          fontSize: 32,
          fontWeight: 700,
        }}
      >
        <span style={{ color: OG_COLORS.navy }}>Coupon</span>
        <span style={{ color: OG_COLORS.red }}>Creek</span>
      </div>

      <div
        style={{
          display: "flex",
          marginTop: 32,
          fontSize: 88,
          fontWeight: 700,
          color: OG_COLORS.navy,
          textAlign: "center",
        }}
      >
        {/* Short and always true, with a code or without; the page itself says which */}
        {storeName} Coupons
      </div>

      <div
        style={{
          display: "flex",
          marginTop: 20,
          fontSize: 36,
          color: OG_COLORS.navy,
          opacity: 0.7,
        }}
      >
        {offerCount > 0
          ? pluralize(offerCount, "active offer", "active offers")
          : "New deals coming soon"}
      </div>

      {bestOffer && (
        <div
          style={{
            marginTop: 28,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: OG_COLORS.red,
            color: OG_COLORS.cream,
            fontSize: 44,
            fontWeight: 700,
            padding: "16px 40px",
            borderRadius: 999,
          }}
        >
          {bestOffer.toUpperCase()}
        </div>
      )}
    </div>,
    {
      ...size,
      fonts: await loadOgFonts(),
    },
  );
}
