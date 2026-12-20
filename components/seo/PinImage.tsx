// components/seo/PinImage.tsx

// A Pinterest pin of a guide, 1000×1500 (2:3). Drawn by ImageResponse, which
// knows only flexbox and inline styles: no Tailwind classes, no grid, and every
// box with more than one child needs display: flex.
//
//   ┌──────────────────────────────┐
//   │ CouponCreek                  │  logo
//   │ ┌────────────┐┌────────────┐ │
//   │ │   photo    ││   photo    │ │  collage: 1–4 tiles; hero: one large photo
//   │ └────────────┘└────────────┘ │
//   │ [GIFT GUIDE]                 │  tag (optional)
//   │ Title, up to three lines     │
//   │ Subtitle, up to two lines    │
//   │▓couponcreek.com Shop the… ▓▓▓│  red bar; the right corner is left free:
//   └──────────────────────────────┘  Pinterest puts its own buttons there

import OgWordmark from "@/components/seo/OgWordmark";
import { OG_COLORS, OG_FONT_FAMILY } from "@/lib/constants/og";
import { PIN_SIZE, pinTitleFontSize, type PinVariant } from "@/lib/pins";

/** The empty border of the pin: text never comes closer to the edge */
const MARGIN = 56;
/** The space between photo tiles */
const GAP = 12;
/** The white space inside a tile around the photo */
const TILE_PADDING = 24;
const HEADER_HEIGHT = 120;
const BAR_HEIGHT = 130;
/**
 * Pinterest draws its own buttons over the bottom-right corner of a pin: the
 * right text of the bar stops this far from the edge, so nothing hides under them.
 */
const SAFE_CORNER = 150;
/**
 * The photo area, about 55% of the pin. Chosen so that the longest text still
 * fits above the bar: a tag, a three-line title and a two-line subtitle.
 */
const PHOTO_AREA_HEIGHT: Record<PinVariant, number> = {
  collage: 800,
  hero: 800,
};
const CONTENT_WIDTH = PIN_SIZE.width - MARGIN * 2;

export interface PinImageProps {
  variant: PinVariant;
  title: string;
  sub?: string;
  tag?: string;
  /** Photos as data: URLs from loadOgPhoto, in order; empty for the text layout */
  photos: readonly string[];
}

export default function PinImage({
  variant,
  title,
  sub,
  tag,
  photos,
}: PinImageProps) {
  const hasPhotos = photos.length > 0;
  const photoAreaHeight = PHOTO_AREA_HEIGHT[variant];
  // Without photos the pin is a designed text pin: cream type on navy, so it
  // looks intended in the feed, not like a picture that failed to load
  const background = hasPhotos ? OG_COLORS.cream : OG_COLORS.navy;
  const textColor = hasPhotos ? OG_COLORS.navy : OG_COLORS.cream;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: background,
        fontFamily: OG_FONT_FAMILY,
      }}
    >
      <div
        style={{
          height: HEADER_HEIGHT,
          display: "flex",
          alignItems: "flex-end",
          padding: `0 ${MARGIN}px 28px`,
        }}
      >
        <OgWordmark fontSize={40} onDark={!hasPhotos} />
      </div>

      {hasPhotos && (
        <div style={{ display: "flex", padding: `0 ${MARGIN}px` }}>
          <PhotoGrid photos={photos} height={photoAreaHeight} />
        </div>
      )}

      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: hasPhotos ? "flex-start" : "center",
          padding: `24px ${MARGIN}px`,
          textAlign: hasPhotos ? "left" : "center",
        }}
      >
        {tag && (
          <div
            style={{
              display: "flex",
              marginBottom: 20,
              padding: "8px 20px",
              borderRadius: 999,
              backgroundColor: hasPhotos ? OG_COLORS.navy : OG_COLORS.red,
              color: OG_COLORS.cream,
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 2,
            }}
          >
            {tag}
          </div>
        )}

        {!hasPhotos && !tag && (
          // A short red stroke above the title: the accent of the text pin
          // (with a tag, the red tag is the accent already)
          <div
            style={{
              width: 120,
              height: 10,
              marginBottom: 40,
              borderRadius: 5,
              backgroundColor: OG_COLORS.red,
            }}
          />
        )}

        <div
          style={{
            display: "flex",
            fontSize: pinTitleFontSize(title, hasPhotos),
            fontWeight: 700,
            lineHeight: 1.1,
            color: textColor,
          }}
        >
          {title}
        </div>

        {sub && (
          <div
            style={{
              display: "flex",
              marginTop: 18,
              fontSize: 36,
              lineHeight: 1.25,
              color: textColor,
              opacity: hasPhotos ? 0.75 : 0.85,
            }}
          >
            {sub}
          </div>
        )}
      </div>

      <div
        style={{
          height: BAR_HEIGHT,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: `0 ${SAFE_CORNER}px 0 ${MARGIN}px`,
          backgroundColor: OG_COLORS.red,
          color: OG_COLORS.cream,
          fontSize: 38,
          fontWeight: 700,
        }}
      >
        <span>couponcreek.com</span>
        <span>Shop the guide →</span>
      </div>
    </div>
  );
}

/**
 * The photo tiles: 1 → one large; 2 → side by side; 3 → one large on the left
 * and two stacked on the right; 4 → two rows of two. Never an empty tile.
 */
function PhotoGrid({
  photos,
  height,
}: {
  photos: readonly string[];
  height: number;
}) {
  const half = (CONTENT_WIDTH - GAP) / 2;
  const halfHeight = (height - GAP) / 2;
  const [first, second, third, fourth] = photos;

  if (!first) return null;

  if (!second) {
    return <Tile src={first} width={CONTENT_WIDTH} height={height} />;
  }

  if (!third) {
    return (
      <div style={{ display: "flex", gap: GAP }}>
        <Tile src={first} width={half} height={height} />
        <Tile src={second} width={half} height={height} />
      </div>
    );
  }

  if (!fourth) {
    return (
      <div style={{ display: "flex", gap: GAP }}>
        <Tile src={first} width={half} height={height} />
        <div style={{ display: "flex", flexDirection: "column", gap: GAP }}>
          <Tile src={second} width={half} height={halfHeight} />
          <Tile src={third} width={half} height={halfHeight} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: GAP }}>
      <div style={{ display: "flex", gap: GAP }}>
        <Tile src={first} width={half} height={halfHeight} />
        <Tile src={second} width={half} height={halfHeight} />
      </div>
      <div style={{ display: "flex", gap: GAP }}>
        <Tile src={third} width={half} height={halfHeight} />
        <Tile src={fourth} width={half} height={halfHeight} />
      </div>
    </div>
  );
}

/** One photo on a white tile, shown whole (contain), never cropped */
function Tile({
  src,
  width,
  height,
}: {
  src: string;
  width: number;
  height: number;
}) {
  return (
    <div
      style={{
        width,
        height,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: OG_COLORS.white,
        borderRadius: 16,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws plain <img>, next/image doesn't work here */}
      <img
        src={src}
        alt=""
        width={width - TILE_PADDING * 2}
        height={height - TILE_PADDING * 2}
        style={{ objectFit: "contain" }}
      />
    </div>
  );
}
