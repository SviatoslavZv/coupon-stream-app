import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SiteAnalytics from "@/components/layout/SiteAnalytics";

// Every public page is cached and rebuilt in the background at most an hour after
// its last build: coupons start and expire by the clock, so a page can't stay
// frozen longer than that. Any admin save resets the cache at once (revalidateSite).
// The number must be written out: Next.js reads it before running the code.
export const revalidate = 3600;

/** Public site frame: header, footer and visitor analytics. The admin area has its own. */
export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <SiteAnalytics />
    </>
  );
}
