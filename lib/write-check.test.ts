// lib/write-check.test.ts

import { describe, expect, it } from "vitest";
import { NOTHING_CHANGED, writeFailure } from "@/lib/write-check";

describe("writeFailure", () => {
  it("is null when a row changed", () => {
    expect(writeFailure({ data: [{ id: "a" }], error: null })).toBeNull();
  });

  it("reports a silent RLS refusal: no error, but no row changed", () => {
    expect(writeFailure({ data: [], error: null })).toBe(NOTHING_CHANGED);
    expect(writeFailure({ data: null, error: null })).toBe(NOTHING_CHANGED);
  });

  it("passes the database error on", () => {
    expect(
      writeFailure({ data: null, error: { message: "permission denied" } }),
    ).toBe("permission denied");
  });
});
