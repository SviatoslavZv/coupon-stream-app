// lib/server-env.ts

// Server-only environment variables, checked once by Zod. Every one is optional:
// without it its feature stays off (no CRON_SECRET → cron routes let nobody in),
// but a value that is set must have the right form. The list: .env.example.

import "server-only";
import { z } from "zod";
import { getPublicEnv, optional, parseEnv } from "@/lib/env";

const ServerEnvSchema = z.object({
  /** Vercel Cron sends it as "Authorization: Bearer <CRON_SECRET>" */
  CRON_SECRET: optional(z.string()),
  /** Bypasses RLS: only the cron recheck uses it (lib/supabase/admin.ts) */
  SUPABASE_SECRET_KEY: optional(z.string()),
  /** Checked again by isValidIndexNowKey: wrong form means IndexNow is skipped */
  INDEXNOW_KEY: optional(z.string()),
  PARTNERBOOST_API_URL: optional(z.url()),
  PARTNERBOOST_PID: optional(z.string().regex(/^\d+$/, "digits only")),
  PARTNERBOOST_CID: optional(z.string().regex(/^\d+$/, "digits only")),
  /** Network APIs (stage C): lib/networks/config.ts. Each network works only with all of its values */
  CJ_PERSONAL_ACCESS_TOKEN: optional(z.string()),
  CJ_COMPANY_ID: optional(z.string().regex(/^\d+$/, "digits only")),
  CJ_WEBSITE_ID: optional(z.string().regex(/^\d+$/, "digits only")),
  RAKUTEN_CLIENT_ID: optional(z.string()),
  RAKUTEN_CLIENT_SECRET: optional(z.string()),
  RAKUTEN_SID: optional(z.string().regex(/^\d+$/, "digits only")),
  /** Sub-networks (lib/subnetwork.ts): clicks to stores with no program of ours */
  SOVRN_API_KEY: optional(
    z.string().regex(/^[A-Za-z0-9]+$/, "letters and digits only"),
  ),
  SKIMLINKS_PUBLISHER_ID: optional(
    z.string().regex(/^\d+X\d+$/, "like 123456X1234567"),
  ),
  /** Set by Vercel itself; not set when the site runs on your computer */
  VERCEL_ENV: optional(z.enum(["production", "preview", "development"])),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

let serverEnv: ServerEnv | undefined;

/** Checked on first use, then remembered. */
export function getServerEnv(): ServerEnv {
  serverEnv ??= parseEnv(ServerEnvSchema, process.env);
  return serverEnv;
}

/** Called once when the server starts (instrumentation.ts): a bad value stops it with a clear message. */
export function checkEnv(): void {
  getPublicEnv();
  getServerEnv();
}
