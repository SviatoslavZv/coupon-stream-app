// lib/supabase/admin.ts

import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import { getPublicEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/server-env";

/**
 * Client with the secret key: bypasses RLS.
 * Only for server tasks without an admin login (cron). Never in the browser.
 */
export function createAdminClient() {
  const secretKey = getServerEnv().SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY is not set. See .env.example.");
  }

  return createClient<Database>(
    getPublicEnv().NEXT_PUBLIC_SUPABASE_URL,
    secretKey,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
