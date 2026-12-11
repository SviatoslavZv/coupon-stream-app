import type { CheckLink } from "@/lib/check-link";

/**
 * Opens the store's own page in a new tab to check an offer by eye.
 * Direct, never through our affiliate link: the check adds no clicks in the networks,
 * and noreferrer keeps the admin address out of the store's logs.
 */
export default function CheckLinkAnchor({
  link,
  compact = false,
  className = "",
}: {
  link: CheckLink;
  /** In table rows: a short "Check ↗", with the full label as a tooltip. */
  compact?: boolean;
  className?: string;
}) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      title={compact ? link.label : undefined}
      className={`whitespace-nowrap text-xs font-medium text-coupon-dark underline hover:text-coupon ${className}`}
    >
      {compact ? "Check ↗" : link.label}
    </a>
  );
}
