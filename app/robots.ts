import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = SITE_URL;

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Filtered category and brand pages (?brand=…&gender=…) repeat the main pages
        disallow: ["/admin/", "/login", "/api/", "/category/*?", "/brand/*?"],
      },
      {
        // Huawei's search crawler: about a fifth of all verified bot requests,
        // almost no visitors from Petal Search for US stores. It obeys robots.txt.
        userAgent: "PetalBot",
        disallow: "/",
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
