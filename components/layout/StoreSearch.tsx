"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useStoreIndex } from "@/components/layout/useStoreIndex";
import { popularStores, searchStores } from "@/lib/store-index";
import { isFaviconUrl } from "@/lib/utils";

interface StoreSearchProps {
  isMobileOverlay?: boolean;
  onCloseMobile?: () => void;
}

export default function StoreSearch({
  isMobileOverlay = false,
  onCloseMobile,
}: StoreSearchProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, load } = useStoreIndex();

  // Typing stays responsive: the list is filtered with the deferred query
  const deferredQuery = useDeferredValue(query);
  const stores = state.status === "ready" ? state.stores : [];
  const filteredStores = searchStores(stores, deferredQuery);
  const isLoading = state.status === "idle" || state.status === "loading";

  // The mobile overlay opens with the cursor in the box: load the list at once
  useEffect(() => {
    if (!isMobileOverlay) return;
    inputRef.current?.focus();
    load();
  }, [isMobileOverlay, load]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setIsOpen(Boolean(e.target.value.trim()));
  };

  const handleSelect = () => {
    setQuery("");
    setIsOpen(false);
    if (onCloseMobile) onCloseMobile();
  };

  useEffect(() => {
    if (isMobileOverlay) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMobileOverlay]);

  // Most popular stores for a quick pick, sorted by number of offers
  const popular = popularStores(stores);

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${isMobileOverlay ? "h-full" : ""}`}
    >
      {/* Search input */}

      <div className="relative flex items-center">
        <input
          ref={inputRef}
          // "text", not "search": the browser's own clear button would double ours
          type="text"
          name="store"
          enterKeyHint="search"
          aria-label="Search stores"
          autoComplete="off"
          value={query}
          onChange={handleSearch}
          onFocus={load}
          placeholder="Search stores (e.g. Nike, ASOS)..."
          className="w-full rounded-full border border-line bg-white py-2.5 pl-10 pr-10 text-sm text-ink placeholder:text-ink/40 focus:border-coupon focus:outline-none focus:ring-2 focus:ring-coupon/20 transition-all"
        />
        <svg
          className="absolute left-3.5 h-4 w-4 text-ink/40"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setIsOpen(false);
            }}
            className="absolute right-3 text-ink/40 hover:text-ink text-xs p-1"
          >
            ✕
          </button>
        )}
      </div>

      {/* Dropdown results (desktop dropdown or mobile overlay) */}
      {(isOpen || isMobileOverlay) && (
        <div
          className={`${
            isMobileOverlay
              ? "mt-4 w-full"
              : "absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-xl"
          }`}
        >
          {/* Nothing typed yet: show popular stores */}
          {!query.trim() && isMobileOverlay && (
            <div className="p-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/40 mb-3">
                Popular Stores
              </p>
              <div className="flex flex-wrap gap-2">
                {popular.map((store) => (
                  <Link
                    key={store.slug}
                    href={`/store/${store.slug}`}
                    onClick={handleSelect}
                    className="flex items-center gap-2 rounded-xl border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink hover:border-coupon"
                  >
                    <span>{store.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Search results */}
          {query.trim() && filteredStores.length > 0 && (
            <div className="flex flex-col gap-1">
              {filteredStores.map((store) => (
                <Link
                  key={store.slug}
                  href={`/store/${store.slug}`}
                  onClick={handleSelect}
                  className="flex items-center justify-between rounded-xl p-2.5 hover:bg-paper transition"
                >
                  <div className="flex items-center gap-3">
                    {store.logoUrl ? (
                      <Image
                        src={store.logoUrl}
                        alt={store.name}
                        width={32}
                        height={32}
                        unoptimized={isFaviconUrl(store.logoUrl)}
                        className="h-8 w-8 rounded-lg object-contain border border-line/50 p-0.5"
                      />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-coupon/10 font-bold text-coupon text-xs">
                        {store.name.charAt(0)}
                      </div>
                    )}
                    <span className="text-sm font-medium text-ink">
                      {store.name}
                    </span>
                  </div>
                  <span className="text-xs text-ink/40">
                    {store.offerCount || 0} offers
                  </span>
                </Link>
              ))}
            </div>
          )}

          {/* The list is still on its way, or could not be loaded */}
          {query.trim() && isLoading && (
            <div className="p-4 text-center text-xs text-ink/60">
              Loading stores…
            </div>
          )}
          {query.trim() && state.status === "failed" && (
            <div className="p-4 text-center text-xs text-ink/60">
              Search is unavailable right now. Try again in a moment.
            </div>
          )}

          {/* Nothing found */}
          {query.trim() &&
            state.status === "ready" &&
            filteredStores.length === 0 && (
              <div className="p-4 text-center text-xs text-ink/60">
                No stores found for &quot;{query}&quot;
              </div>
            )}
        </div>
      )}
    </div>
  );
}
