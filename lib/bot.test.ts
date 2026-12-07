import { describe, expect, it } from "vitest";
import { isBotUserAgent } from "@/lib/bot";

describe("isBotUserAgent", () => {
  it("lets a normal browser through", () => {
    expect(
      isBotUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe(false);
  });

  it("catches known crawlers", () => {
    expect(
      isBotUserAgent(
        "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
      ),
    ).toBe(true);
    expect(
      isBotUserAgent(
        "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
      ),
    ).toBe(true);
  });

  it("treats a missing User-Agent as a robot", () => {
    expect(isBotUserAgent(null)).toBe(true);
    expect(isBotUserAgent("")).toBe(true);
  });
});
