import { describe, expect, it, vi } from "vitest";

import {
  NetworkRequestError,
  requestTarget,
  requestText,
  retryAfterMs,
  type Fetch,
} from "@/lib/networks/http";

const noWait = vi.fn(async () => {});

/** A fetch that answers with the given responses in turn */
function fakeFetch(...responses: Array<Response | Error>) {
  const queue = [...responses];
  return vi.fn<Fetch>(async () => {
    const next = queue.shift();
    if (!next) throw new Error("no more responses");
    if (next instanceof Error) throw next;
    return next;
  });
}

describe("requestText", () => {
  it("returns the body of a 200", async () => {
    const fetch = fakeFetch(new Response("ok"));
    await expect(
      requestText("https://api.example/x", {}, { fetch, sleep: noWait }),
    ).resolves.toBe("ok");
  });

  it("retries a 429, waiting as Retry-After asks", async () => {
    const sleep = vi.fn(async () => {});
    const fetch = fakeFetch(
      new Response("slow down", {
        status: 429,
        headers: { "Retry-After": "3" },
      }),
      new Response("ok"),
    );
    await expect(
      requestText("https://api.example/x", {}, { fetch, sleep }),
    ).resolves.toBe("ok");
    expect(sleep).toHaveBeenCalledWith(3000);
  });

  it("retries a dropped connection, then gives up with a clear error", async () => {
    const fetch = fakeFetch(
      new Error("reset"),
      new Error("reset"),
      new Error("reset"),
    );
    const request = requestText(
      "https://api.example/x?token=secret",
      {},
      { fetch, sleep: noWait, retries: 2 },
    );
    await expect(request).rejects.toThrow(NetworkRequestError);
    await expect(request).rejects.not.toThrow(/secret/);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("does not retry a 401: a wrong token stays wrong", async () => {
    const fetch = fakeFetch(new Response("no", { status: 401 }));
    await expect(
      requestText("https://api.example/x", {}, { fetch, sleep: noWait }),
    ).rejects.toMatchObject({ status: 401, target: "api.example/x" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("retryAfterMs and requestTarget", () => {
  it("reads seconds and caps long waits", () => {
    expect(retryAfterMs("2")).toBe(2000);
    expect(retryAfterMs("600")).toBe(30_000);
    expect(retryAfterMs(null)).toBeNull();
    expect(retryAfterMs("soon")).toBeNull();
  });

  it("names a request without its query string", () => {
    expect(
      requestTarget(
        "https://link-search.api.cj.com/v2/link-search?website-id=1",
      ),
    ).toBe("link-search.api.cj.com/v2/link-search");
  });
});
