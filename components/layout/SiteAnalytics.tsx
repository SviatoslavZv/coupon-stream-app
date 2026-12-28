import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import RegionAnalytics from "@/components/layout/RegionAnalytics";
import { getPublicEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/server-env";

/**
 * Visitor analytics for the public site only: the admin area is not tracked.
 * Cookieless Vercel Analytics counts everyone; Google Analytics and Clarity
 * set cookies, so they load only outside Europe (lib/analytics-region.ts).
 * Loaded only on the live site (Vercel production), so local work and preview
 * deployments don't add our own visits to the statistics.
 */
export default function SiteAnalytics() {
  if (getServerEnv().VERCEL_ENV !== "production") {
    return null;
  }

  const { NEXT_PUBLIC_GA_ID: gaId, NEXT_PUBLIC_CLARITY_ID: clarityId } =
    getPublicEnv();

  return (
    <>
      {/* Vercel Analytics & Speed Insights */}
      <Analytics />
      <SpeedInsights />

      {/* Google Analytics and Clarity set cookies: outside Europe only, no banner needed */}
      {(gaId || clarityId) && (
        <RegionAnalytics gaId={gaId} clarityId={clarityId} />
      )}
    </>
  );
}
