import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SiteAnalytics from "@/components/layout/SiteAnalytics";

// Every public page is cached and rebuilt only when something on it changes
// (lib/revalidate.ts): an admin save, the network import, or the calendar —
// the nightly day change (app/api/cron/day-change) rebuilds the pages where a
// coupon expired or started. A week is only the safety net in case a rebuild
// was missed. The number must be written out: Next.js reads it before running the code.
export const revalidate = 604800;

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
