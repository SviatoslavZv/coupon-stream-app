import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = SITE_URL;

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Filtered category and brand pages (?brand=…&gender=…) repeat the main pages
      disallow: ["/admin/", "/login", "/api/", "/category/*?", "/brand/*?"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
