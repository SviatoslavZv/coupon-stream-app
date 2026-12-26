// app/api/store-index/route.ts
//
// The header search's store list (lib/store-index.ts) as JSON. Built once and
// served from the CDN like a static page; rebuilt when the stores or their
// offer counts change (lib/revalidate.ts), a week being only the safety net.

import { getStores } from "@/lib/stores";
import { toStoreIndex } from "@/lib/store-index";

export const revalidate = 604800;

export async function GET() {
  return Response.json(toStoreIndex(await getStores()));
}
