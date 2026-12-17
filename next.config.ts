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
    dangerouslyAllowSVG: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      {
        protocol: "https",
        hostname: "www.google.com",
      },
      {
        protocol: "https",
        hostname: "logo.clearbit.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "dummyimage.com",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
    ],
  },
};

export default nextConfig;
