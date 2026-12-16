// lib/auth.ts

import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// One check per page render: cache() reuses the result for every caller.
// Server actions are not part of a render, so each action still checks on its own.
//
// getClaims() checks the login token's signature on this server, with the
// project's public key (ECC P-256), instead of asking Supabase over the network
// each time as getUser() did. A forged or expired token fails the check the same way.
export const requireAdmin = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const role: unknown = data?.claims.app_metadata?.role;

  if (error || role !== "admin") {
    redirect("/login");
  }

  return supabase;
});
