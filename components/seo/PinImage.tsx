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
//   │▓(C) couponcreek.com Shop… ▓▓▓│  red bar; the right corner is left free:
//   └──────────────────────────────┘  Pinterest puts its own buttons there
//
// Without photos (text pin): navy, the title in the middle, and below it the
// stores the guide picks from, so the pin still tells what is inside.

import OgWordmark from "@/components/seo/OgWordmark";
import { OG_COLORS, OG_FONT_FAMILY } from "@/lib/constants/og";
import { PIN_SIZE, pinTitleFontSize, type PinVariant } from "@/lib/pins";

/** The empty border of the pin: text never comes closer to the edge */
const MARGIN = 56;
/** The space between photo tiles */
const GAP = 12;
/** The white space inside a tile around the photo: small, so products look large */
const TILE_PADDING = 10;
const HEADER_HEIGHT = 120;
const BAR_HEIGHT = 130;
/** The round "C" badge before couponcreek.com in the bar */
const BADGE_SIZE = 64;
const SUB_FONT_SIZE = 42;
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
  /** Store names for the text pin (guideStoreNames); not shown when there are photos */
  stores?: readonly string[];
}

export default function PinImage({
  variant,
  title,
  sub,
  tag,
  photos,
  stores = [],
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
              fontSize: SUB_FONT_SIZE,
              lineHeight: 1.25,
              color: textColor,
              opacity: hasPhotos ? 0.75 : 0.85,
            }}
          >
            {sub}
          </div>
        )}

        {!hasPhotos && stores.length > 0 && <StoreList stores={stores} />}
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
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: BADGE_SIZE,
              height: BADGE_SIZE,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 999,
              backgroundColor: OG_COLORS.cream,
              color: OG_COLORS.red,
              fontSize: 42,
              fontWeight: 700,
            }}
          >
            C
          </div>
          <span>couponcreek.com</span>
        </div>
        <span>Shop the guide →</span>
      </div>
    </div>
  );
}

/** The text pin's "Picks from" line: the guide's stores as cream outlined pills */
function StoreList({ stores }: { stores: readonly string[] }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        marginTop: 64,
      }}
    >
      <div
        style={{
          display: "flex",
          marginBottom: 20,
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 3,
          color: OG_COLORS.cream,
          opacity: 0.7,
        }}
      >
        PICKS FROM
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 14,
          maxWidth: CONTENT_WIDTH,
        }}
      >
        {stores.map((name) => (
          <div
            key={name}
            style={{
              display: "flex",
              padding: "10px 24px",
              borderRadius: 999,
              border: `3px solid ${OG_COLORS.cream}`,
              color: OG_COLORS.cream,
              fontSize: 32,
              fontWeight: 700,
            }}
          >
            {name}
          </div>
        ))}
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
