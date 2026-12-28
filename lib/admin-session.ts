// lib/admin-session.ts
//
// Is this request from a browser signed in to the admin? Only the cookie
// names are looked at: Supabase keeps the session in "sb-<project>-auth-token"
// (split into ".0", ".1"… when long). Sign-up is closed, so the only person
// who can hold that cookie is the admin. Nothing is verified here, on purpose:
// it costs no call to Supabase, and a faked cookie only makes a click count
// less (as our own), never more.

/** The Supabase project ref from its URL: https://<ref>.supabase.co */
function projectRef(supabaseUrl: string): string | null {
  try {
    return new URL(supabaseUrl).hostname.split(".")[0] || null;
  } catch {
    return null;
  }
}

export function hasAdminSessionCookie(
  cookieNames: Iterable<string>,
  supabaseUrl: string,
): boolean {
  const ref = projectRef(supabaseUrl);
  if (!ref) return false;

  const name = `sb-${ref}-auth-token`;
  for (const cookie of cookieNames) {
    if (cookie === name || cookie.startsWith(`${name}.`)) return true;
  }
  return false;
}
