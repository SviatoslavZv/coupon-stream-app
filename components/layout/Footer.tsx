import Link from "next/link";

const FOOTER_LINK_CLASS = "py-1 transition hover:text-ink";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto max-w-6xl px-4 pt-4 pb-5">
        {/* Navigation and copyright */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs sm:text-sm text-ink/70 order-2 sm:order-1">
            © {new Date().getFullYear()} CouponCreek. All rights reserved.
          </p>

          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-xs sm:text-sm text-ink/70 order-1 sm:order-2">
            <Link href="/about" className={FOOTER_LINK_CLASS}>
              About
            </Link>
            <Link href="/how-we-verify" className={FOOTER_LINK_CLASS}>
              How We Verify
            </Link>
            <Link href="/disclaimer" className={FOOTER_LINK_CLASS}>
              Disclaimer
            </Link>
            <Link href="/privacy-policy" className={FOOTER_LINK_CLASS}>
              Privacy Policy
            </Link>
            <Link href="/terms-of-use" className={FOOTER_LINK_CLASS}>
              Terms of Use
            </Link>
            <Link href="/cookie-policy" className={FOOTER_LINK_CLASS}>
              Cookie Policy
            </Link>
            <Link
              href="/contact"
              className="font-medium text-ink/80 hover:text-coupon transition py-1"
            >
              Contact Us
            </Link>
          </nav>
        </div>

        {/* Affiliate disclaimer, under a thin line */}
        <p className="mt-3 border-t border-line/30 pt-2 text-xs leading-relaxed text-ink/70">
          CouponCreek may earn a commission when you buy through links on our
          site. This does not affect the price you pay. All promo codes and
          deals are 100% free for users.
        </p>
      </div>
    </footer>
  );
}
