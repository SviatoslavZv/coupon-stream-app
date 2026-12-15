// lib/cron.ts

import "server-only";
import { timingSafeEqual } from "node:crypto";
import { getServerEnv } from "@/lib/server-env";

/**
 * Lets in only requests from Vercel Cron: header Authorization: Bearer <CRON_SECRET>.
 * If CRON_SECRET is not set, nobody gets in.
 */
export function isAuthorizedCronRequest(request: Request): boolean {
  const secret = getServerEnv().CRON_SECRET;
  if (!secret) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");

  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}
