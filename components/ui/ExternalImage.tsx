// components/ui/ExternalImage.tsx

import { hasImageFailed } from "@/lib/image";

/**
 * A picture hosted by a store or a network: product photos, logos, banners.
 *
 * Why a plain <img> and not next/image: the pictures come from hundreds of store
 * domains that next/image would need listed in advance. This component is the one
 * place where that rule is switched off, with the same loading behaviour everywhere.
 */
export default function ExternalImage({
  src,
  alt,
  className,
  width,
  height,
  eager = false,
  onFailed,
  onLoaded,
}: {
  src: string;
  /** What the picture shows. Empty ("") when the text next to it already says it. */
  alt: string;
  className?: string;
  /**
   * The picture's real size in pixels, when known before it loads. The browser then
   * reserves a box of the right shape at once, and nothing below it jumps on load.
   * The picture is still sized by className; these only give it its proportions.
   */
  width?: number | null;
  height?: number | null;
  /** Load at once (the first screen) instead of when scrolled near. */
  eager?: boolean;
  /**
   * Called when the picture cannot load: the store blocks it on other sites or the address is wrong.
   * Also catches a failure that happened before the page became interactive.
   */
  onFailed?: () => void;
  /**
   * Called with the picture once it has loaded, so the caller can read its real size.
   * Also catches a picture that loaded before the page became interactive.
   */
  onLoaded?: (img: HTMLImageElement) => void;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- see the comment above
    <img
      src={src}
      alt={alt}
      width={width ?? undefined}
      height={height ?? undefined}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      ref={
        onFailed || onLoaded
          ? (img) => {
              if (hasImageFailed(img)) onFailed?.();
              else if (img?.complete) onLoaded?.(img);
            }
          : undefined
      }
      onError={onFailed}
      onLoad={onLoaded ? (event) => onLoaded(event.currentTarget) : undefined}
      className={className}
    />
  );
}
