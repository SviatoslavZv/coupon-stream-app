import Link from "next/link";
import type { ReactNode } from "react";
import type { AmazonProduct } from "@/lib/partnerboost";
import { amazonProductUrl } from "@/lib/constants/amazon";
import CheckLinkAnchor from "@/components/admin/CheckLinkAnchor";
import ExternalImage from "@/components/ui/ExternalImage";

/** "← Back to import": returns to the same search and page of the Amazon import. */
export function BackToImportLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="mb-4 inline-block text-sm text-ink/60 hover:text-coupon-dark"
    >
      ← Back to import
    </Link>
  );
}

/** The Amazon product being added: photo, name, key numbers and a link to check it on Amazon. */
export default function AmazonProductSummary({
  product,
  details,
  checkLabel,
}: {
  product: AmazonProduct;
  /** The numbers that matter on this page, e.g. commission and coupon. */
  details: ReactNode;
  checkLabel: string;
}) {
  return (
    <div className="mb-6 flex gap-4 rounded-2xl border border-line bg-white p-4">
      {product.imageUrl && (
        <ExternalImage
          src={product.imageUrl}
          alt={product.name}
          className="h-24 w-24 shrink-0 rounded-lg object-contain"
        />
      )}
      <div className="text-sm">
        <p className="font-medium leading-snug text-ink">{product.name}</p>
        <p className="mt-1 text-xs text-ink/60">{details}</p>
        <CheckLinkAnchor
          link={{ href: amazonProductUrl(product.asin), label: checkLabel }}
          className="mt-2 inline-block"
        />
      </div>
    </div>
  );
}
