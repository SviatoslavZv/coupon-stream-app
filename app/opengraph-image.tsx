import { ImageResponse } from "next/og";
import { OG_COLORS, OG_FONT_FAMILY } from "@/lib/constants/og";
import { loadOgFonts } from "@/lib/og-fonts";

export const alt = "CouponCreek — Promo Codes & Deals for Top Fashion Stores";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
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
          fontSize: 96,
          fontWeight: 700,
        }}
      >
        <span style={{ color: OG_COLORS.navy }}>Coupon</span>
        <span style={{ color: OG_COLORS.red }}>Creek</span>
      </div>
      <div
        style={{
          marginTop: 24,
          fontSize: 36,
          color: OG_COLORS.navy,
          opacity: 0.7,
        }}
      >
        Promo Codes & Deals for Top Fashion Stores
      </div>
    </div>,
    {
      ...size,
      fonts: await loadOgFonts(),
    },
  );
}
