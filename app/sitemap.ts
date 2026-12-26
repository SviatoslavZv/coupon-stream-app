import type { MetadataRoute } from "next";
import { buildSitemapEntries } from "@/lib/sitemap";

// Rebuilt when offer counts change (lib/revalidate.ts revalidateSummaries);
// a week, like the public pages, is only the safety net
export const revalidate = 604800;

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemapEntries();
}
