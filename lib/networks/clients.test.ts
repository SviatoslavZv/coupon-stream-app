import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { createCjClient, CJ_PAGE_DELAY_MS } from "@/lib/networks/cj-client";
import type { Fetch } from "@/lib/networks/http";
import { collectPages } from "@/lib/networks/pages";
import { createRakutenClient } from "@/lib/networks/rakuten-client";

const fixture = (name: string) =>
  readFileSync(join("test", "fixtures", "networks", name), "utf8");

/** Answers by the path of the request; records every URL asked */
function routedFetch(routes: Record<string, () => Response>) {
  return vi.fn<Fetch>(async (input) => {
    const url = new URL(String(input));
    const route = routes[url.pathname];
    if (!route) return new Response("not found", { status: 404 });
    return route();
  });
}

const askedUrls = (fetch: ReturnType<typeof routedFetch>) =>
  fetch.mock.calls.map(([input]) => new URL(String(input)));

describe("collectPages", () => {
  it("reads page 1, then the rest with a pause, up to the cap", async () => {
    const sleep = vi.fn(async () => {});
    const fetchPage = vi.fn(async (page: number) => ({
      items: [page],
      totalPages: 5,
    }));
    const result = await collectPages(fetchPage, {
      maxPages: 3,
      delayMs: 100,
      sleep,
    });
    expect(result).toEqual({ items: [1, 2, 3], pagesRead: 3, truncated: true });
    expect(sleep).toHaveBeenCalledTimes(2);
  });
});

describe("createCjClient", () => {
  const config = { token: "t", companyId: "111", websiteId: "222" };

  it("walks Link Search pages with our website id and a pause", async () => {
    // The fixture says total-matched 258 with 3 records: with 100 per page that is 3 pages
    const fetch = routedFetch({
      "/v2/link-search": () => new Response(fixture("cj-links-coupons.xml")),
    });
    const sleep = vi.fn(async () => {});
    const batch = await createCjClient(config, { fetch, sleep }).fetchOffers();

    expect(batch.pagesRead).toBe(3);
    expect(batch.truncated).toBe(false);
    expect(batch.offers).toHaveLength(9);
    expect(sleep).toHaveBeenCalledWith(CJ_PAGE_DELAY_MS);

    const [first] = askedUrls(fetch);
    expect(first.searchParams.get("website-id")).toBe("222");
    expect(first.searchParams.get("advertiser-ids")).toBe("joined");
    const [, init] = fetch.mock.calls[0];
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer t");
  });

  it("asks Advertiser Lookup with our company id", async () => {
    const fetch = routedFetch({
      "/v2/advertiser-lookup": () =>
        new Response(fixture("cj-advertisers-joined.xml")),
    });
    const partners = await createCjClient(config, {
      fetch,
      sleep: async () => {},
    }).fetchPartners();
    expect(partners.length).toBeGreaterThan(0);
    expect(askedUrls(fetch)[0].searchParams.get("requestor-cid")).toBe("111");
  });
});

describe("createRakutenClient", () => {
  const config = { clientId: "id", clientSecret: "secret", sid: "333" };
  const tokenResponse = () =>
    Response.json({ access_token: "tok", expires_in: 3600 });

  it("gets a token once and uses it for every page of coupons", async () => {
    const fetch = routedFetch({
      "/token": tokenResponse,
      "/coupon/1.0": () => new Response(fixture("rakuten-coupons.xml")),
    });
    const batch = await createRakutenClient(config, {
      fetch,
      sleep: async () => {},
    }).fetchOffers();

    const paths = askedUrls(fetch).map((url) => url.pathname);
    expect(paths.filter((path) => path === "/token")).toHaveLength(1);
    // TotalPages 4 in the fixture
    expect(paths.filter((path) => path === "/coupon/1.0")).toHaveLength(4);
    expect(batch.offers).toHaveLength(16);

    const couponCall = fetch.mock.calls.find(([input]) =>
      String(input).includes("/coupon/1.0"),
    );
    expect(new Headers(couponCall?.[1]?.headers).get("authorization")).toBe(
      "Bearer tok",
    );
    expect(
      askedUrls(fetch)
        .find((url) => url.pathname === "/coupon/1.0")
        ?.searchParams.get("network"),
    ).toBe("1");
  });

  it("sends the key and scope to /token", async () => {
    const fetch = routedFetch({
      "/token": tokenResponse,
      "/v1/partnerships": () =>
        new Response(fixture("rakuten-partnerships.json")),
    });
    const partners = await createRakutenClient(config, {
      fetch,
      sleep: async () => {},
    }).fetchPartners();
    expect(partners.map((partner) => partner.advertiserId)).toContain("54250");

    const [, init] = fetch.mock.calls[0];
    expect(new Headers(init?.headers).get("authorization")).toBe(
      `Bearer ${Buffer.from("id:secret").toString("base64")}`,
    );
    expect(String(init?.body)).toBe("scope=333");
  });

  it("stops at a refused token without retrying", async () => {
    const fetch = routedFetch({
      "/token": () => new Response("bad", { status: 401 }),
    });
    await expect(
      createRakutenClient(config, {
        fetch,
        sleep: async () => {},
      }).fetchOffers(),
    ).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
