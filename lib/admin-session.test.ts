import { describe, expect, it } from "vitest";
import { hasAdminSessionCookie } from "@/lib/admin-session";

const URL = "https://abcd1234.supabase.co";

describe("hasAdminSessionCookie", () => {
  it("finds the session cookie, whole or split", () => {
    expect(hasAdminSessionCookie(["sb-abcd1234-auth-token"], URL)).toBe(true);
    expect(
      hasAdminSessionCookie(
        ["theme", "sb-abcd1234-auth-token.0", "sb-abcd1234-auth-token.1"],
        URL,
      ),
    ).toBe(true);
  });

  it("ignores other cookies and other projects", () => {
    expect(hasAdminSessionCookie([], URL)).toBe(false);
    expect(hasAdminSessionCookie(["sb-other-auth-token"], URL)).toBe(false);
    expect(
      hasAdminSessionCookie(["sb-abcd1234-auth-token-code-verifier"], URL),
    ).toBe(false);
  });
});
