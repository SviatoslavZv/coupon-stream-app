"use client";

import { useState } from "react";
import { parseNetworkOffer, type ParsedOffer } from "@/lib/network-offer";

const NETWORK_NAMES: Record<NonNullable<ParsedOffer["network"]>, string> = {
    rakuten: "Rakuten",
    cj: "CJ",
};

/**
 * Paste a Rakuten card with its "Get link" HTML (or a CJ link) and fill the coupon form from it.
 * Reads the text in the browser only: nothing is fetched or saved here.
 */
export default function NetworkOfferPaste({
    brandLabels,
    onRead,
}: {
    brandLabels: string[];
    onRead: (offer: ParsedOffer) => void;
}) {
    const [pasted, setPasted] = useState("");
    const [offer, setOffer] = useState<ParsedOffer | null>(null);

    function handleRead() {
        const result = parseNetworkOffer(pasted, brandLabels);
        setOffer(result);
        onRead(result);
    }

    return (
        <div className="mb-6 rounded-xl border border-line bg-paper p-4">
            <label htmlFor="networkOffer" className="mb-1 block text-sm font-medium text-ink">
                Paste from Rakuten or CJ (optional)
            </label>
            <p className="mb-2 text-xs text-ink/50">
                The whole card plus the HTML from “Get link”. The form below fills in; check every field before saving.
            </p>
            <textarea
                id="networkOffer"
                rows={4}
                value={pasted}
                onChange={(event) => setPasted(event.target.value)}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono text-xs text-ink focus:border-coupon focus:outline-none"
            />
            <button
                type="button"
                onClick={handleRead}
                disabled={!pasted.trim()}
                className="mt-2 rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-ink transition hover:border-coupon hover:text-coupon disabled:opacity-50"
            >
                Fill the form
            </button>

            {offer && offer.warnings.length > 0 && (
                <ul className="mt-3 flex flex-col gap-1 rounded-lg border border-coupon bg-coupon/5 px-3 py-2 text-xs text-coupon">
                    {offer.warnings.map((warning) => (
                        <li key={warning}>⚠ {warning}</li>
                    ))}
                </ul>
            )}
            {offer && offer.warnings.length === 0 && (
                <p className="mt-3 text-xs text-ink/60">
                    ✓ Filled{offer.network ? ` from ${NETWORK_NAMES[offer.network]}` : ""}
                    {offer.linkId ? `, link ${offer.linkId}` : ""}. Shorten the title and check every field.
                </p>
            )}
        </div>
    );
}