// lib/click-guard.test.ts

import { describe, expect, it } from "vitest";
import { judgeClick, markOwnClick } from "@/lib/click-guard";

const CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const HOST = "www.couponcreek.com";

describe("judgeClick", () => {
  it("lets through a click on our page", () => {
    expect(
      judgeClick(
        {
          userAgent: CHROME,
          fetchSite: "same-origin",
          referer: `https://${HOST}/store/x`,
        },
        HOST,
      ),
    ).toBe("human");
  });

  it("accepts the bare domain and www as one site", () => {
    expect(
      judgeClick(
        { userAgent: CHROME, fetchSite: "same-site", referer: null },
        HOST,
      ),
    ).toBe("human");
  });

  it("stops a request that did not come from our page", () => {
    // Typed, bookmarked or fetched by a script: Sec-Fetch-Site says none / cross-site
    expect(
      judgeClick({ userAgent: CHROME, fetchSite: "none", referer: null }, HOST),
    ).toBe("not-from-page");
    expect(
      judgeClick(
        {
          userAgent: CHROME,
          fetchSite: "cross-site",
          referer: "https://spam.example/",
        },
        HOST,
      ),
    ).toBe("not-from-page");
  });

  it("never sends a click without Sec-Fetch-Site to the network", () => {
    // Our Referer is easy to copy: robots did exactly that (click log, 21–23.12)
    expect(
      judgeClick(
        {
          userAgent: CHROME,
          fetchSite: null,
          referer: "https://couponcreek.com/guides/a",
        },
        HOST,
      ),
    ).toBe("no-fetch-site");
    expect(
      judgeClick({ userAgent: CHROME, fetchSite: null, referer: null }, HOST),
    ).toBe("not-from-page");
    expect(
      judgeClick(
        { userAgent: CHROME, fetchSite: null, referer: "not a url" },
        HOST,
      ),
    ).toBe("not-from-page");
  });

  it("stops known robots and requests without a User-Agent", () => {
    expect(
      judgeClick(
        {
          userAgent: "Googlebot/2.1 (+http://www.google.com/bot.html)",
          fetchSite: "same-origin",
          referer: null,
        },
        HOST,
      ),
    ).toBe("bot");
    expect(
      judgeClick(
        { userAgent: null, fetchSite: "same-origin", referer: null },
        HOST,
      ),
    ).toBe("bot");
  });
});

describe("markOwnClick", () => {
  it("marks a person's click from a signed-in browser as our own", () => {
    expect(markOwnClick("human", true)).toBe("admin");
    expect(markOwnClick("human", false)).toBe("human");
  });

  it("leaves robots and stopped clicks as they are, signed in or not", () => {
    expect(markOwnClick("bot", true)).toBe("bot");
    expect(markOwnClick("not-from-page", true)).toBe("not-from-page");
    expect(markOwnClick("no-fetch-site", true)).toBe("no-fetch-site");
  });
});
