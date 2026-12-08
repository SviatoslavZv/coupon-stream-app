import type { MetadataRoute } from "next";
import { buildSitemapEntries } from "@/lib/sitemap";

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemapEntries();
}
