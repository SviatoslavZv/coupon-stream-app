"use client";

// Google Analytics and Microsoft Clarity, outside Europe only
// (lib/analytics-region.ts): no consent banner is needed. The browser decides
// after hydration, so the static page is the same for everyone.

import { useSyncExternalStore } from "react";
import Script from "next/script";
import { GoogleAnalytics } from "@next/third-parties/google";
import { mayLoadCookieAnalytics } from "@/lib/analytics-region";

// The time zone never changes while the page is open
const subscribeNever = () => () => {};
const clientSnapshot = () =>
  mayLoadCookieAnalytics(Intl.DateTimeFormat().resolvedOptions().timeZone);
const serverSnapshot = () => false;

export default function RegionAnalytics({
  gaId,
  clarityId,
}: {
  gaId?: string;
  clarityId?: string;
}) {
  const mayLoad = useSyncExternalStore(
    subscribeNever,
    clientSnapshot,
    serverSnapshot,
  );
  if (!mayLoad) return null;

  return (
    <>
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
