"use client";
import { sendGAEvent } from "@next/third-parties/google";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Coupon } from "@/types";
import ShareButton from "@/components/ui/ShareButton";
import { formatShortDate } from "@/lib/utils";
import { openInNewTab } from "@/lib/open-in-new-tab";
import { couponClickPath } from "@/lib/click-target";
import { buttonClass } from "@/components/ui/button-styles";
import ExternalImage from "@/components/ui/ExternalImage";

// Verification label and status shown on the coupon
interface StatusLabel {
  text: string;
  isExpired: boolean;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const RECENT_DAYS = 3;

/**
 * now is null while the page is built and hydrated: the cached HTML may be
 * days old, so it carries the plain date ("Verified Dec 24"), the same on the
 * server and in the browser. Once the page is live, the browser's clock turns
 * it into "Verified today" / "yesterday" / "N days ago".
 */
function formatVerifiedLabel(
  isoDate: string | null | undefined,
  isExpired: boolean,
  now: Date | null,
): StatusLabel | null {
  if (isExpired) {
    return { text: "Expired", isExpired: true };
  }

  if (!isoDate) return null;
  if (!now) {
    return { text: `Verified ${formatShortDate(isoDate)}`, isExpired: false };
  }

  const diffMs = now.getTime() - new Date(isoDate).getTime();
  const diffDays = Math.max(0, Math.floor(diffMs / MS_PER_DAY));

  if (diffDays === 0) return { text: "Verified today", isExpired: false };
  if (diffDays === 1) return { text: "Verified yesterday", isExpired: false };
  if (diffDays <= RECENT_DAYS) {
    return { text: `Verified ${diffDays} days ago`, isExpired: false };
  }

  return { text: `Verified ${formatShortDate(isoDate)}`, isExpired: false };
}

// True only in the browser after hydration: a store that never changes,
// read differently on the server and on the client
const subscribeNever = () => () => {};
const useIsHydrated = () =>
  useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

export default function CouponItem({
  coupon,
  storeSlug,
  isExpired,
}: {
  coupon: Coupon;
  storeSlug: string;
  /** Decided by the loader (lib/store-coupons.ts), not by this card's clock */
  isExpired: boolean;
}) {
  const isHydrated = useIsHydrated();
  const [isRevealed, setIsRevealed] = useState(false);
  const [justCopied, setJustCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [isHighlighted, setIsHighlighted] = useState(false);
  // The product photo comes from the store's site and may disappear (sold out, moved, blocked): then we hide it
  const [photoFailed, setPhotoFailed] = useState(false);

  const anchorId = `coupon-${coupon.id}`;
  const affiliateUrl = couponClickPath(storeSlug, coupon.id);

  useEffect(() => {
    if (window.location.hash === `#${anchorId}`) {
      const revealTimer = setTimeout(() => setIsHighlighted(true), 0);
      const hideTimer = setTimeout(() => setIsHighlighted(false), 2000);

      return () => {
        clearTimeout(revealTimer);
        clearTimeout(hideTimer);
      };
    }
  }, [anchorId]);

  const handleShowCode = () => {
    const codeText = coupon.code?.trim() || "";

    sendGAEvent("event", "coupon_click", {
      event_category: "Coupon",
      event_label: coupon.title,
      store_slug: storeSlug,
      coupon_id: coupon.id,
      coupon_type: "code",
    });

    if (codeText && typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard
        .writeText(codeText)
        .then(() => {
          setJustCopied(true);
          setTimeout(() => setJustCopied(false), 2000);
        })
        .catch((err) => {
          console.error("Clipboard access denied:", err);
        });
    }

    setIsRevealed(true);
    openInNewTab(affiliateUrl);
  };

  const handleGetDeal = () => {
    sendGAEvent("event", "coupon_click", {
      event_category: "Coupon",
      event_label: coupon.title,
      store_slug: storeSlug,
      coupon_id: coupon.id,
      coupon_type: "deal",
    });
    openInNewTab(affiliateUrl);
  };

  const handleCopyAgain = () => {
    const codeText = coupon.code?.trim() || "";
    if (codeText && typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard
        .writeText(codeText)
        .then(() => {
          setJustCopied(true);
          setTimeout(() => setJustCopied(false), 2000);
        })
        .catch((err) => {
          console.error("Clipboard access denied:", err);
        });
    }
  };

  const status = formatVerifiedLabel(
    coupon.lastVerifiedAt,
    isExpired,
    isHydrated ? new Date() : null,
  );
  const hasValidCode = Boolean(coupon.code && coupon.code.trim().length > 0);

  // A coupon counts as a code only if it has not expired and the code actually exists
  const isCodeType = (coupon.type === "code" || hasValidCode) && !isExpired;

  return (
    <div
      id={anchorId}
      className={`overflow-hidden rounded-2xl border bg-white transition-colors duration-700 ${
        isExpired
          ? "border-line"
          : isHighlighted
            ? "border-coupon bg-coupon/5"
            : "border-line"
      }`}
    >
      {/* Main block */}
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <div className="flex items-center justify-between sm:w-36 sm:shrink-0 sm:flex-col sm:justify-center text-left sm:text-center">
          <span
            className={`font-display text-2xl font-black uppercase leading-none ${isExpired ? "text-ink/60" : "text-coupon-dark"}`}
          >
            {coupon.discountLabel}
          </span>

          <div className="flex items-center gap-1.5 sm:hidden">
            <span className="font-mono text-[11px] uppercase tracking-wide text-ink/80">
              {isCodeType ? "Code" : "Sale"}
            </span>
            {status && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  status.isExpired
                    ? "bg-gray-100 text-gray-700"
                    : "bg-green-50 text-green-700"
                }`}
              >
                {!status.isExpired && <span>✓</span>} {status.text}
              </span>
            )}
          </div>
        </div>

        {/* Coupon title with labels, and the product picture when there is one */}
        <div className="flex flex-1 items-center gap-3 sm:gap-4">
          {coupon.imageUrl && !photoFailed && (
            // Decorative: the title next to it already says what the product is, so alt is empty
            <ExternalImage
              src={coupon.imageUrl}
              alt=""
              onFailed={() => setPhotoFailed(true)}
              className="h-20 w-20 shrink-0 rounded-xl bg-white object-contain sm:h-28 sm:w-28"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="hidden items-center gap-2 sm:flex">
              <span className="font-mono text-xs uppercase tracking-wide text-ink/80">
                {isCodeType ? "Code" : "Sale"}
              </span>
              {status && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    status.isExpired
                      ? "bg-gray-100 text-gray-700"
                      : "bg-green-50 text-green-700"
                  }`}
                >
                  {!status.isExpired && <span>✓</span>} {status.text}
                </span>
              )}
            </div>

            <h2 className="mt-1 font-medium text-ink text-base sm:text-lg leading-snug">
              {coupon.title}
            </h2>
          </div>
        </div>

        {/* Action button */}
        <div className="w-full shrink-0 sm:w-auto">
          {isCodeType ? (
            isRevealed ? (
              <div className="relative inline-flex w-full items-stretch overflow-hidden rounded-full bg-coupon-dark sm:w-auto">
                <input
                  type="text"
                  readOnly
                  value={coupon.code || ""}
                  onFocus={(e) => e.target.select()}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                  aria-label="Coupon code"
                  className="w-full min-w-0 flex-1 cursor-text bg-transparent px-5 py-3 text-center text-sm font-bold text-white outline-none sm:min-w-30 sm:py-2.5"
                />
                <button
                  type="button"
                  onClick={handleCopyAgain}
                  aria-label="Copy code"
                  className="flex shrink-0 items-center justify-center border-l border-white/25 px-4 text-white transition hover:bg-coupon cursor-pointer"
                >
                  {justCopied ? (
                    <span className="text-xs font-semibold whitespace-nowrap">
                      ✓ Copied
                    </span>
                  ) : (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleShowCode}
                className="inline-flex w-full items-center justify-center rounded-full bg-coupon-dark px-5 py-3 text-sm font-bold text-white transition-all duration-300 hover:bg-coupon active:scale-95 cursor-pointer whitespace-nowrap sm:w-auto sm:min-w-30 sm:py-2.5"
              >
                Show Code
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={handleGetDeal}
              className={`inline-flex w-full cursor-pointer items-center justify-center rounded-full px-5 py-3 text-sm font-semibold text-white transition active:scale-95 whitespace-nowrap sm:w-auto sm:min-w-30 sm:py-2.5 ${
                isExpired
                  ? "bg-ink/10 text-ink/70 hover:bg-ink/15"
                  : "bg-coupon-dark hover:bg-coupon"
              }`}
            >
              {isExpired ? "Expired Deal" : "Get Deal"}
            </button>
          )}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="flex items-center justify-between border-t border-line px-4 py-2.5 sm:px-5">
        <button
          type="button"
          onClick={() => setShowDetails(!showDetails)}
          className="text-left text-xs font-medium text-ink/80 hover:text-ink cursor-pointer transition"
        >
          {showDetails ? "Hide Details −" : "See Details +"}
        </button>

        <ShareButton
          path={`/store/${storeSlug}#${anchorId}`}
          title={`${coupon.title} — CouponCreek`}
          className={buttonClass("outline", "sm")}
        >
          {isCodeType ? "Share Code" : "Share Deal"}
        </ShareButton>
      </div>

      {/* Details accordion */}
      {
        <div
          className={`grid transition-all duration-300 ease-in-out ${
            showDetails
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="border-t border-line bg-paper px-4 py-3.5 sm:px-5 text-sm text-ink/70">
              <p className="leading-relaxed">{coupon.description}</p>
              {coupon.expiresAt && (
                <p
                  className={`mt-1.5 text-xs ${isExpired ? "font-semibold text-red-600" : "text-ink/40"}`}
                >
                  {isExpired
                    ? `Expired on ${coupon.expiresAt}`
                    : `Expires ${coupon.expiresAt}`}
                </p>
              )}
            </div>
          </div>
        </div>
      }
    </div>
  );
}
