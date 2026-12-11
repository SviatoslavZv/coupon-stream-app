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
  eager = false,
  onFailed,
}: {
  src: string;
  /** What the picture shows. Empty ("") when the text next to it already says it. */
  alt: string;
  className?: string;
  /** Load at once (the first screen) instead of when scrolled near. */
  eager?: boolean;
  /**
   * Called when the picture cannot load: the store blocks it on other sites or the address is wrong.
   * Also catches a failure that happened before the page became interactive.
   */
  onFailed?: () => void;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- see the comment above
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      ref={
        onFailed
          ? (img) => {
              if (hasImageFailed(img)) onFailed();
            }
          : undefined
      }
      onError={onFailed}
      className={className}
    />
  );
}
