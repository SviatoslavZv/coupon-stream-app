"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { isFaviconUrl } from "@/lib/utils";
import type { Store } from "@/types";

export default function StoreCard({ store }: { store: Store }) {
  const [imgError, setImgError] = useState(false);

  // First letter of the store name, for the placeholder logo
  const firstLetter = store.name ? store.name.charAt(0).toUpperCase() : "S";

  return (
    <Link
      href={`/store/${store.slug}`}
      className="group block overflow-hidden rounded-2xl border border-line bg-white transition hover:shadow-md"
    >
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-paper">
          {store.logoUrl && !imgError ? (
            <Image
              src={store.logoUrl}
              alt={`${store.name} logo`}
              width={32}
              height={32}
              unoptimized={isFaviconUrl(store.logoUrl)}
              className="h-8 w-8 object-contain"
              onError={() => setImgError(true)}
            />
          ) : (
            /* Placeholder logo with the store's first letter */
            <span className="font-display text-lg font-bold text-ink/60">
              {firstLetter}
            </span>
          )}
        </div>

        <span className="font-mono text-xs text-ink/80">
          {store.offerCount > 0 ? `${store.offerCount} offers` : "No offers"}
        </span>
      </div>

      <div className="px-5 pb-3">
        <h2 className="font-display text-lg font-bold text-ink">
          {store.name}
        </h2>
        <p
          className={
            store.offerCount > 0
              ? "text-sm font-medium uppercase text-coupon-dark"
              : "text-sm font-medium text-ink/40"
          }
        >
          {store.offerCount > 0 ? store.bestOffer : "Check back soon"}
        </p>
      </div>

      <div
        className="h-2 w-full"
        style={{
          backgroundImage:
            "radial-gradient(circle at 6px 6px, transparent 6px, var(--color-line) 6px)",
          backgroundSize: "12px 12px",
          backgroundPosition: "bottom",
        }}
        aria-hidden="true"
      />
    </Link>
  );
}
