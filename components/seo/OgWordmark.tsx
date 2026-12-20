// components/seo/OgWordmark.tsx

// The CouponCreek logo as text for generated images (Open Graph, Pinterest pins):
// "Coupon" in navy, "Creek" in red. One place, so every image shows the same mark.

import { OG_COLORS } from "@/lib/constants/og";

export default function OgWordmark({ fontSize }: { fontSize: number }) {
  return (
    <div style={{ display: "flex", fontSize, fontWeight: 700 }}>
      <span style={{ color: OG_COLORS.navy }}>Coupon</span>
      <span style={{ color: OG_COLORS.red }}>Creek</span>
    </div>
  );
}
