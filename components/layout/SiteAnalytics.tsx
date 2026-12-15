import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
import { getPublicEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/server-env";

/**
 * Visitor analytics for the public site only: the admin area is not tracked.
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

      {/* Third-party analytics */}
      {gaId && <GoogleAnalytics gaId={gaId} />}
      {clarityId && (
        <Script
          id="microsoft-clarity"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "${clarityId}");
            `,
          }}
        />
      )}
    </>
  );
}
