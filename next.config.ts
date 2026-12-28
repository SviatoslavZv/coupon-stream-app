import type { NextConfig } from "next";
import { RENAMED_STORE_SLUGS } from "./lib/constants/redirects";

/**
 * Sent with every page. Our pages may not be shown inside another site's frame:
 * that stops a page (the admin login above all) from being laid under someone
 * else's invisible button. And the browser must trust the type we send instead
 * of guessing it from the content.
 * Referrer-Policy is left to the browser on purpose: its default already tells
 * the stores which site a click came from, which some affiliate programs check.
 */
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  async redirects() {
    return Object.entries(RENAMED_STORE_SLUGS).flatMap(([from, to]) => [
      // The store page and everything under it (the share image)
      {
        source: `/store/${from}/:path*`,
        destination: `/store/${to}/:path*`,
        permanent: true,
      },
      // Coupon buttons: /api/go/<slug>?coupon=… (the query string is passed on as is)
      {
        source: `/api/go/${from}`,
        destination: `/api/go/${to}`,
        permanent: true,
      },
    ]);
  },
  images: {
    // Store logos: Google's favicon service and, for one store, ui-avatars.com,
    // which can answer with SVG. SVG may carry a script, so Next.js asks for the
    // two settings below together with it: the browser gets the picture as a
    // download-type file in a sandbox where no script runs.
    // They go through our optimizer, so the visitor's browser never asks Google
    // (Privacy Policy). Other pictures (products, banners) are plain <img>
    // (components/ui/ExternalImage.tsx).
    // Hobby includes 5K transformations a month, each cache miss or stale copy is
    // one. Logos hardly ever change: keep each optimized copy for 31 days. Fine
    // for tens of stores; before the mass import (C4c) logos move to our own
    // storage, served as they are, or thousands of stores would pass the limit.
    minimumCacheTTL: 2678400,
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.google.com",
        pathname: "/s2/**",
      },
      { protocol: "https", hostname: "ui-avatars.com" },
      // Our own storage (logos uploaded later)
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
};

export default nextConfig;
