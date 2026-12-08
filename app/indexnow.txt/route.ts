import { getIndexNowKey } from "@/lib/indexnow";

/**
 * /indexnow.txt holds our IndexNow key. Search engines read it to make sure
 * the pages we report really belong to us. The key is public by design.
 */
export function GET() {
  const key = getIndexNowKey();
  if (!key) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(key, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
