// lib/metadata.ts

import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants/site";

export function buildPageMetadata({
  title,
  description,
  path,
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  /** Ask search engines not to index this version of the page; they still follow its links. */
  noindex?: boolean;
}): Metadata {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const absoluteUrl = `${SITE_URL}${cleanPath}`;

  return {
    title,
    description,

    alternates: {
      canonical: absoluteUrl,
    },

    ...(noindex ? { robots: { index: false, follow: true } } : {}),

    openGraph: {
      title,
      description,
      url: absoluteUrl, // This must be an absolute URL too
      siteName: "CouponCreek",
      type: "website",
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export function notFoundMetadata(title: string): Metadata {
  return {
    title,
    robots: { index: false, follow: false },
  };
}
