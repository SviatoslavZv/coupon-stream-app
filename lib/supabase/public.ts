// lib/supabase/public.ts

import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/supabase";

let publicClient: SupabaseClient<Database> | undefined;

/**
 * Supabase as any visitor sees it: the public (anon) key, no cookies, no login.
 * For public pages, the redirect and cron. Reading no cookies lets Next.js cache
 * the pages (app/(site)/layout.tsx), and RLS shows what every visitor sees, even
 * when the admin is logged in. Admin reads and writes use requireAdmin() instead.
 *
 * One client for the whole server: it holds no user, so it is safe to share.
 */
export function getPublicClient(): SupabaseClient<Database> {
  const env = getPublicEnv();
  publicClient ??= createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  return publicClient;
}
