"use client";

import { useState } from "react";
import CouponForm, { type CouponFormValues } from "@/components/admin/CouponForm";
import NetworkOfferPaste from "@/components/admin/NetworkOfferPaste";
import type { ParsedOffer } from "@/lib/network-offer";
import type { AdminCouponRow } from "@/lib/coupons";
import type { Brand } from "@/lib/brands";
import type { StoreOption } from "@/lib/stores";
import type { FormState } from "@/types";

/** "Bloomingdale's" and "bloomingdales" are the same store */
function normalizeName(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Turns a read offer into starting values for the coupon form */
function toFormValues(offer: ParsedOffer, storeOptions: StoreOption[]): CouponFormValues {
    const store = offer.storeName
        ? storeOptions.find((option) => normalizeName(option.name) === normalizeName(offer.storeName ?? ""))
        : undefined;

    return {
        storeId: store?.id,
        type: offer.code ? "code" : "sale",
        discountLabel: offer.discountLabel ?? "",
        code: offer.code ?? "",
        title: offer.text ?? "",
        description: offer.text ?? "",
        expiresAt: offer.expiresAt ?? undefined,
        brand: offer.brand,
        affiliateLink: offer.affiliateLink,
    };
}

/** Add Coupon: optional paste from a network on top, the usual form below */
export default function NewCouponForm({
    action,
    brands,
    storeOptions,
    activeCoupons,
}: {
    action: (prevState: FormState | null, formData: FormData) => Promise<FormState>;
    brands: Brand[];
    storeOptions: StoreOption[];
    /** Live coupons of every store, for the duplicate hint */
    activeCoupons: AdminCouponRow[];
}) {
    const [values, setValues] = useState<CouponFormValues | undefined>(undefined);
    // A new key gives the form a fresh start with the new values
    const [formKey, setFormKey] = useState(0);
    const [storeMissing, setStoreMissing] = useState<string | null>(null);

    function handleRead(offer: ParsedOffer) {
        const next = toFormValues(offer, storeOptions);
        setStoreMissing(offer.storeName && !next.storeId ? offer.storeName : null);
        setValues(next);
        setFormKey((key) => key + 1);
    }

    return (
        <>
            <NetworkOfferPaste
                brandLabels={brands.map((brand) => brand.label)}
                onRead={handleRead}
            />
            {storeMissing && (
                <p className="mb-4 rounded-lg border border-coupon bg-coupon/5 px-3 py-2 text-xs text-coupon">
                    ⚠ No store named “{storeMissing}” on the site: choose the store yourself.
                </p>
            )}
            <CouponForm
                key={formKey}
                action={action}
                brands={brands}
                storeOptions={storeOptions}
                initialValues={values}
                activeCoupons={activeCoupons}
            />
        </>
    );
}