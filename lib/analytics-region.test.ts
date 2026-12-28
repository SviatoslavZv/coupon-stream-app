import { describe, expect, it } from "vitest";
import { mayLoadTrackers } from "@/lib/analytics-region";

describe("mayLoadTrackers", () => {
  it("loads outside Europe", () => {
    expect(mayLoadTrackers("America/New_York")).toBe(true);
    expect(mayLoadTrackers("America/Los_Angeles")).toBe(true);
    expect(mayLoadTrackers("Asia/Tokyo")).toBe(true);
  });

  it("stays off in Europe, the EU zones elsewhere, and an unknown zone", () => {
    expect(mayLoadTrackers("Europe/Berlin")).toBe(false);
    expect(mayLoadTrackers("Europe/London")).toBe(false);
    expect(mayLoadTrackers("Europe/Kiev")).toBe(false);
    expect(mayLoadTrackers("Atlantic/Canary")).toBe(false);
    expect(mayLoadTrackers("Asia/Nicosia")).toBe(false);
    expect(mayLoadTrackers(undefined)).toBe(false);
  });
});
