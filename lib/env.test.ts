// lib/env.test.ts

import { describe, expect, it } from "vitest";
import { z } from "zod";
import { optional, parseEnv } from "@/lib/env";

const Schema = z.object({
  REQUIRED_URL: z.url(),
  OPTIONAL_ID: optional(z.string().regex(/^\d+$/)),
});

describe("parseEnv", () => {
  it("returns the checked values", () => {
    expect(
      parseEnv(Schema, {
        REQUIRED_URL: "https://x.supabase.co",
        OPTIONAL_ID: "42",
      }),
    ).toEqual({ REQUIRED_URL: "https://x.supabase.co", OPTIONAL_ID: "42" });
  });

  it("treats an empty value as not set", () => {
    expect(
      parseEnv(Schema, {
        REQUIRED_URL: "https://x.supabase.co",
        OPTIONAL_ID: "",
      }),
    ).toEqual({ REQUIRED_URL: "https://x.supabase.co" });
  });

  it("names every problem and never shows the values", () => {
    const check = () => parseEnv(Schema, { OPTIONAL_ID: "secret-123" });
    expect(check).toThrow(/REQUIRED_URL/);
    expect(check).toThrow(/OPTIONAL_ID/);
    expect(check).not.toThrow(/secret-123/);
  });
});
