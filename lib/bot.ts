// lib/bot.ts

import { isbot } from "isbot";

/**
 * True when a request comes from a robot (search crawler, SEO scanner, AI scraper,
 * link preview) rather than a person's browser. Real browsers always send a
 * User-Agent, so a missing one counts as a robot too.
 */
export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent?.trim()) return true;
  return isbot(userAgent);
}
