"use client";

import { useState } from "react";
import CouponForm, {
  type CouponFormValues,
} from "@/components/admin/CouponForm";
import NetworkOfferPaste from "@/components/admin/NetworkOfferPaste";
import { findOfferStore, type ParsedOffer } from "@/lib/network-offer";
import type { AdminCouponRow } from "@/lib/admin-coupons";
import type { Brand } from "@/lib/brands";
import type { StoreSiteOption } from "@/lib/admin-stores";
import type { FormState } from "@/types";
import { isoDateInDays } from "@/lib/utils";

/** Turns a read offer into starting values for the coupon form */
function toFormValues(
  offer: ParsedOffer,
  storeOptions: StoreSiteOption[],
): CouponFormValues {
  const store = findOfferStore(offer, storeOptions);

  return {
    storeId: store?.id,
    type: offer.code ? "code" : "sale",
    discountLabel: offer.discountLabel ?? "",
    code: offer.code ?? "",
    title: offer.text ?? "",
    description: offer.text ?? "",
    // Only a future start matters: an offer that already began is live at once
    startsAt:
      offer.startsOn && offer.startsOn > isoDateInDays(0)
        ? offer.startsOn
        : undefined,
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
  initialValues,
}: {
  action: (
    prevState: FormState | null,
    formData: FormData,
  ) => Promise<FormState>;
  brands: Brand[];
  /** Stores with their sites: the site tells which store an offer is for */
  storeOptions: StoreSiteOption[];
  /** Live coupons of every store, for the duplicate hint */
  activeCoupons: AdminCouponRow[];
  /** Starting values, e.g. the coupon being duplicated */
  initialValues?: CouponFormValues;
}) {
  const [values, setValues] = useState(initialValues);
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
          ⚠ No store named “{storeMissing}” on the site: choose the store
          yourself.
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
