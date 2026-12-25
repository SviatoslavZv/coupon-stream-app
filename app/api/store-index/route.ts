// app/api/store-index/route.ts
//
// The header search's store list (lib/store-index.ts) as JSON. Built once and
// served from the CDN like a static page; an admin save rebuilds it
// (revalidateSite in lib/admin-actions.ts), otherwise at most hourly.

import { getStores } from "@/lib/stores";
import { toStoreIndex } from "@/lib/store-index";

export const revalidate = 3600;

export async function GET() {
  return Response.json(toStoreIndex(await getStores()));
}
