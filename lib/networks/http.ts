// lib/networks/http.ts
//
// The one way the import talks to a network: a request with a time limit,
// a few calm retries when the network is busy (429) or failing (5xx), and an
// error that names the request without its secrets. fetch is passed in, so
// tests run without the internet.

export type Fetch = typeof fetch;

export interface RequestOptions {
  fetch: Fetch;
  /** Per attempt */
  timeoutMs?: number;
  /** Extra attempts after the first */
  retries?: number;
  /** First wait before a retry; doubles each time */
  backoffMs?: number;
  /** For tests: how to wait */
  sleep?: (ms: number) => Promise<void>;
}

/** A failed network request: what was asked (no query string, it can hold IDs) and the status */
export class NetworkRequestError extends Error {
  constructor(
    readonly target: string,
    readonly status: number | null,
    detail: string,
  ) {
    super(`${target}: ${detail}`);
    this.name = "NetworkRequestError";
  }
}

const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);
/** The longest wait a Retry-After header may ask for */
const MAX_RETRY_AFTER_MS = 30_000;

export const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** "https://api.cj.com/v2/link-search?website-id=…" → "api.cj.com/v2/link-search" */
export function requestTarget(url: string): string {
  try {
    const { host, pathname } = new URL(url);
    return `${host}${pathname}`;
  } catch {
    return "invalid url";
  }
}

/** Seconds or an HTTP date, as Retry-After allows; null when absent or odd */
export function retryAfterMs(header: string | null, now = Date.now()) {
  if (!header) return null;
  const seconds = Number(header);
  const ms = Number.isFinite(seconds)
    ? seconds * 1000
    : Date.parse(header) - now;
  return Number.isFinite(ms) && ms >= 0
    ? Math.min(ms, MAX_RETRY_AFTER_MS)
    : null;
}

/** GET or POST with retries; the body comes back as text, any other status throws */
export async function requestText(
  url: string,
  init: RequestInit,
  options: RequestOptions,
): Promise<string> {
  const {
    fetch: doFetch,
    timeoutMs = 20_000,
    retries = 2,
    backoffMs = 2_000,
    sleep: wait = sleep,
  } = options;
  const target = requestTarget(url);

  for (let attempt = 0; ; attempt += 1) {
    let response: Response;
    try {
      response = await doFetch(url, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      // Timeout or no connection: worth another try
      if (attempt < retries) {
        await wait(backoffMs * 2 ** attempt);
        continue;
      }
      const detail = error instanceof Error ? error.name : "request failed";
      throw new NetworkRequestError(target, null, detail);
    }

    if (response.ok) return response.text();

    if (RETRY_STATUSES.has(response.status) && attempt < retries) {
      // Read the body so the connection is freed, then wait
      await response.body?.cancel();
      const asked = retryAfterMs(response.headers.get("retry-after"));
      await wait(asked ?? backoffMs * 2 ** attempt);
      continue;
    }

    await response.body?.cancel();
    throw new NetworkRequestError(
      target,
      response.status,
      `HTTP ${response.status}`,
    );
  }
}
