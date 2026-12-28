import { describe, expect, it } from "vitest";
import { mayLoadCookieAnalytics } from "@/lib/analytics-region";

describe("mayLoadCookieAnalytics", () => {
  it("loads outside Europe", () => {
    expect(mayLoadCookieAnalytics("America/New_York")).toBe(true);
    expect(mayLoadCookieAnalytics("America/Los_Angeles")).toBe(true);
    expect(mayLoadCookieAnalytics("Asia/Tokyo")).toBe(true);
  });

  it("stays off in Europe, the EU zones elsewhere, and an unknown zone", () => {
    expect(mayLoadCookieAnalytics("Europe/Berlin")).toBe(false);
    expect(mayLoadCookieAnalytics("Europe/London")).toBe(false);
    expect(mayLoadCookieAnalytics("Europe/Kiev")).toBe(false);
    expect(mayLoadCookieAnalytics("Atlantic/Canary")).toBe(false);
    expect(mayLoadCookieAnalytics("Asia/Nicosia")).toBe(false);
    expect(mayLoadCookieAnalytics(undefined)).toBe(false);
  });
});
