// scripts/network-samples.mjs
//
// Stage C1: first real requests to the CJ and Rakuten APIs, to see which fields
// they actually return before any import code is written.
//
//   node --env-file=.env.local scripts/network-samples.mjs
//
// Each answer is saved as it came to tmp/network-samples/ (ignored by git) and a
// short summary is printed: HTTP status, size, how many records, and the field
// names of the first record. Tokens are never printed or saved: the Rakuten
// access token lives only in memory for this run.
//
// Requests go one after another, with small pages (SAMPLE_SIZE), so the run stays
// far below the networks' rate limits.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const OUTPUT_DIR = join("tmp", "network-samples");
const SAMPLE_SIZE = 20;
const TIMEOUT_MS = 20_000;

const REQUIRED = [
  "CJ_PERSONAL_ACCESS_TOKEN",
  "CJ_COMPANY_ID",
  "CJ_WEBSITE_ID",
  "RAKUTEN_CLIENT_ID",
  "RAKUTEN_CLIENT_SECRET",
  "RAKUTEN_SID",
];

const missing = REQUIRED.filter((name) => !process.env[name]?.trim());
if (missing.length > 0) {
  console.error(`Missing in .env.local: ${missing.join(", ")}`);
  process.exit(1);
}

const env = Object.fromEntries(
  REQUIRED.map((name) => [name, process.env[name].trim()]),
);

/** One HTTP request with a time limit; the body comes back as text */
async function request(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return { status: response.status, body: await response.text() };
}

/** Rakuten: exchange the client ID and secret for an access token (one hour) */
async function rakutenAccessToken() {
  const key = Buffer.from(
    `${env.RAKUTEN_CLIENT_ID}:${env.RAKUTEN_CLIENT_SECRET}`,
  ).toString("base64");

  const { status, body } = await request("https://api.linksynergy.com/token", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ scope: env.RAKUTEN_SID }),
  });

  if (status !== 200) {
    throw new Error(`Rakuten token request failed with HTTP ${status}`);
  }
  const token = JSON.parse(body).access_token;
  if (typeof token !== "string" || token === "") {
    throw new Error("Rakuten token response has no access_token");
  }
  return token;
}

/** Field names of the first record: XML child tags, or JSON keys */
function firstRecordFields(body, itemTag) {
  if (itemTag === null) return [];

  if (itemTag === "json") {
    try {
      const data = JSON.parse(body);
      const list = Array.isArray(data)
        ? data
        : Object.values(data).find(Array.isArray);
      const first = list?.[0];
      return first && typeof first === "object" ? Object.keys(first) : [];
    } catch {
      return [];
    }
  }

  const match = body.match(
    new RegExp(`<(?:\\w+:)?${itemTag}[\\s>][\\s\\S]*?</(?:\\w+:)?${itemTag}>`),
  );
  if (!match) return [];
  const names = [...match[0].matchAll(/<(?:\w+:)?([\w-]+)[\s>/]/g)].map(
    (found) => found[1],
  );
  return [...new Set(names)].filter((name) => name !== itemTag);
}

function countRecords(body, itemTag) {
  if (itemTag === null || itemTag === "json") return null;
  return (body.match(new RegExp(`<(?:\\w+:)?${itemTag}[\\s>]`, "g")) ?? [])
    .length;
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });

  const cjHeaders = { Authorization: `Bearer ${env.CJ_PERSONAL_ACCESS_TOKEN}` };
  const rakutenToken = await rakutenAccessToken();
  const rakutenHeaders = { Authorization: `Bearer ${rakutenToken}` };

  /** name, url, headers, the tag of one record ("json" for JSON, null to skip) */
  const samples = [
    {
      name: "cj-advertisers-joined.xml",
      url: `https://advertiser-lookup.api.cj.com/v2/advertiser-lookup?requestor-cid=${env.CJ_COMPANY_ID}&advertiser-ids=joined&records-per-page=${SAMPLE_SIZE}`,
      headers: cjHeaders,
      itemTag: "advertiser",
    },
    {
      name: "cj-links.xml",
      url: `https://link-search.api.cj.com/v2/link-search?website-id=${env.CJ_WEBSITE_ID}&advertiser-ids=joined&records-per-page=${SAMPLE_SIZE}`,
      headers: cjHeaders,
      itemTag: "link",
    },
    {
      name: "cj-links-coupons.xml",
      url: `https://link-search.api.cj.com/v2/link-search?website-id=${env.CJ_WEBSITE_ID}&advertiser-ids=joined&promotion-type=coupon&records-per-page=${SAMPLE_SIZE}`,
      headers: cjHeaders,
      itemTag: "link",
    },
    {
      name: "rakuten-coupons.xml",
      url: `https://api.linksynergy.com/coupon/1.0?resultsperpage=${SAMPLE_SIZE}&pagenumber=1`,
      headers: rakutenHeaders,
      itemTag: "link",
    },
    {
      name: "rakuten-merchants-approved.xml",
      url: "https://api.linksynergy.com/linklocator/1.0/getMerchByAppStatus/approved",
      headers: rakutenHeaders,
      itemTag: "return",
    },
    {
      name: "rakuten-partnerships.json",
      url: `https://api.linksynergy.com/v1/partnerships?partner_status=active&limit=${SAMPLE_SIZE}`,
      headers: { ...rakutenHeaders, Accept: "application/json" },
      itemTag: "json",
    },
  ];

  for (const sample of samples) {
    try {
      const { status, body } = await request(sample.url, {
        headers: sample.headers,
      });
      await writeFile(join(OUTPUT_DIR, sample.name), body);

      const count = countRecords(body, sample.itemTag);
      const fields = firstRecordFields(body, sample.itemTag);
      console.log(
        [
          `${sample.name}: HTTP ${status}, ${body.length} bytes`,
          count === null ? null : `${count} records`,
          fields.length > 0 ? `fields: ${fields.join(", ")}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
      );
    } catch (error) {
      console.log(`${sample.name}: failed — ${error.message}`);
    }
  }

  console.log(`\nSaved to ${OUTPUT_DIR}/ (not in git).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
