// components/seo/GuideShareImage.tsx

// The share image of a guide (Open Graph): what Facebook, Telegram, Pinterest
// and messengers show for a guide link. In the style of our pins: the first
// product photo, the guide title on cream, the red couponcreek.com bar.
// Drawn by ImageResponse, which knows only flexbox and inline styles.

import { pluralize } from "@/lib/utils";
import { OG_COLORS, OG_FONT_FAMILY } from "@/lib/constants/og";

/** Long titles get a smaller font, so they fit in three or four lines. */
function titleFontSize(title: string, hasPhoto: boolean): number {
  const base = title.length <= 28 ? 64 : title.length <= 48 ? 54 : 46;
  // Without a photo the title has the full width
  return hasPhoto ? base : base + 12;
}

export default function GuideShareImage({
  title,
  itemCount,
  photo,
}: {
  title: string;
  itemCount: number;
  /** A data: URL from loadOgPhoto, or null for the text-only layout */
  photo: string | null;
}) {
  const hasPhoto = photo !== null;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: OG_COLORS.cream,
        fontFamily: OG_FONT_FAMILY,
      }}
    >
      <div style={{ flex: 1, display: "flex" }}>
        {photo && (
          <div
            style={{
              width: 552,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: OG_COLORS.white,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws plain <img>, next/image doesn't work here */}
            <img
              src={photo}
              alt=""
              width={472}
              height={472}
              style={{ objectFit: "contain" }}
            />
          </div>
        )}

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: hasPhoto ? "flex-start" : "center",
            padding: "40px 56px",
          }}
        >
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700 }}>
            <span style={{ color: OG_COLORS.navy }}>Coupon</span>
            <span style={{ color: OG_COLORS.red }}>Creek</span>
          </div>

          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontSize: titleFontSize(title, hasPhoto),
              fontWeight: 700,
              lineHeight: 1.15,
              color: OG_COLORS.navy,
              textAlign: hasPhoto ? "left" : "center",
            }}
          >
            {title}
          </div>

          {itemCount > 0 && (
            <div
              style={{
                display: "flex",
                marginTop: 20,
                fontSize: 32,
                color: OG_COLORS.navy,
                opacity: 0.7,
              }}
            >
              {pluralize(itemCount, "hand-picked item")}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          height: 78,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 48px",
          backgroundColor: OG_COLORS.red,
          color: OG_COLORS.cream,
          fontSize: 30,
          fontWeight: 700,
        }}
      >
        <span>couponcreek.com</span>
        <span>Read the guide →</span>
      </div>
    </div>
  );
}
