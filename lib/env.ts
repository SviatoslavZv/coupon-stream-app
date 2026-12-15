// lib/env.ts

// The public environment variables (NEXT_PUBLIC_*), checked once by Zod.
// Safe in the browser: Next.js copies these values into the browser code at build.
// Server secrets live in lib/server-env.ts. The full list with examples: .env.example.

import { z } from "zod";

/** An empty value in .env ("NEXT_PUBLIC_GA_ID=") counts as not set. */
export function optional<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional(),
  );
}

/**
 * The values checked by the schema, or an error that names every problem.
 * Only names and Zod's messages go into the error, never the values: they may be secrets.
 */
export function parseEnv<T extends z.ZodType>(
  schema: T,
  values: Record<string, string | undefined>,
): z.infer<T> {
  const result = schema.safeParse(values);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".")} (${issue.message})`)
      .join(", ");
    throw new Error(
      `Environment variables are missing or wrong: ${problems}. See .env.example.`,
    );
  }
  return result.data;
}

const PublicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_GA_ID: optional(z.string()),
  NEXT_PUBLIC_CLARITY_ID: optional(z.string()),
  NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: optional(z.string()),
});

export type PublicEnv = z.infer<typeof PublicEnvSchema>;

let publicEnv: PublicEnv | undefined;

/** Checked on first use, then remembered. */
export function getPublicEnv(): PublicEnv {
  publicEnv ??= parseEnv(PublicEnvSchema, {
    // One by one, not process.env as a whole: Next.js puts a NEXT_PUBLIC_ value
    // into the browser code only where it sees process.env.<NAME> written out
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID,
    NEXT_PUBLIC_CLARITY_ID: process.env.NEXT_PUBLIC_CLARITY_ID,
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  });
  return publicEnv;
}

const SiteUrlEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: optional(z.url()),
});

/**
 * NEXT_PUBLIC_SITE_URL on its own: lib/constants/site.ts reads it as soon as it is
 * imported (tests too), so it must not wait for the Supabase keys.
 */
export function readSiteUrlEnv(): string | undefined {
  return parseEnv(SiteUrlEnvSchema, {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  }).NEXT_PUBLIC_SITE_URL;
}
