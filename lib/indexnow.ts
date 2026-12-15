// lib/indexnow.ts

import "server-only";
import { SITE_URL } from "@/lib/constants/site";
import { getServerEnv } from "@/lib/server-env";
import { buildIndexNowBody, isValidIndexNowKey } from "@/lib/indexnow-payload";

/** One shared address: Bing, Yandex, Seznam and others pass the URLs to each other. */
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export type IndexNowResult =
  | { status: "sent"; count: number }
  | { status: "skipped"; reason: string }
  | { status: "failed"; reason: string };

/** The key from the INDEXNOW_KEY environment variable, or null when it is missing or invalid. */
export function getIndexNowKey(): string | null {
  const key = getServerEnv().INDEXNOW_KEY?.trim();
  return isValidIndexNowKey(key) ? key : null;
}

/**
 * Tells search engines that these pages are new or changed.
 * Never throws: a failed ping must not break a cron job or an admin action.
 */
export async function submitToIndexNow(
  urls: readonly string[],
): Promise<IndexNowResult> {
  const key = getIndexNowKey();
  if (!key) {
    return { status: "skipped", reason: "INDEXNOW_KEY is not set" };
  }
  if (!SITE_URL.startsWith("https://")) {
    // Local work (http://localhost:3000): search engines can't reach it
    return { status: "skipped", reason: "not the live site" };
  }

  const body = buildIndexNowBody(SITE_URL, key, urls);
  if (body.urlList.length === 0) {
    return { status: "skipped", reason: "no changed pages" };
  }

  try {
    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
    });
    // 200 = accepted, 202 = accepted, the key is still being checked
    if (response.ok) {
      return { status: "sent", count: body.urlList.length };
    }
    return { status: "failed", reason: `IndexNow answered ${response.status}` };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "network error";
    return { status: "failed", reason };
  }
}
