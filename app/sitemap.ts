import type { MetadataRoute } from "next";
import { buildSitemapEntries } from "@/lib/sitemap";

// Rebuilt at most an hour after the last build, like the public pages
export const revalidate = 3600;

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemapEntries();
}
