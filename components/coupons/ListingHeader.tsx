import Link from "next/link";
import type { ReactNode } from "react";
import PageTitle, { PageLead } from "@/components/ui/PageTitle";

/** Title, offer count and a "clear filters" link (only while a filter is on). */
export default function ListingHeader({
  title,
  lead,
  clearHref,
  clearLabel,
}: {
  title: string;
  lead: ReactNode;
  /** The page without filters; null hides the link. */
  clearHref: string | null;
  clearLabel: string;
}) {
  return (
    <div className="flex items-baseline justify-between">
      <div>
        <PageTitle>{title}</PageTitle>
        <PageLead>{lead}</PageLead>
      </div>
      {clearHref && (
        <Link
          href={clearHref}
          className="text-xs font-semibold text-coupon-dark transition hover:underline"
        >
          ✕ {clearLabel}
        </Link>
      )}
    </div>
  );
}
