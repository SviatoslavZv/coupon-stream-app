import { describe, expect, it } from "vitest";
import { subnetworkUrl } from "@/lib/subnetwork";

const SITE = "https://www.example-store.com/sale?a=1&b=2";

describe("subnetworkUrl", () => {
  it("is off without a key", () => {
    expect(subnetworkUrl(SITE, "example-store", {})).toBeNull();
  });

  it("wraps the whole store address for Sovrn, labelled with the store", () => {
    const url = new URL(
      subnetworkUrl(SITE, "example-store", { sovrnKey: "abc123" }) ?? "",
    );
    expect(url.origin).toBe("https://redirect.viglink.com");
    expect(url.searchParams.get("key")).toBe("abc123");
    expect(url.searchParams.get("u")).toBe(SITE);
    expect(url.searchParams.get("cuid")).toBe("example-store");
  });

  it("wraps for Skimlinks, and prefers Sovrn when both are set", () => {
    const skim = new URL(
      subnetworkUrl(SITE, "Odd Slug!", { skimlinksId: "123X456" }) ?? "",
    );
    expect(skim.origin).toBe("https://go.skimresources.com");
    expect(skim.searchParams.get("id")).toBe("123X456");
    expect(skim.searchParams.get("url")).toBe(SITE);
    expect(skim.searchParams.get("xcust")).toBe("oddslug");

    const both = subnetworkUrl(SITE, "s", {
      sovrnKey: "abc123",
      skimlinksId: "123X456",
    });
    expect(both?.startsWith("https://redirect.viglink.com/")).toBe(true);
  });
});
