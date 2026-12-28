// components/admin/ClickLogCard.tsx

// Dashboard tile: what /api/go did with outbound clicks over the last days.
// "People" reached a network; "Robots" and "Not from our page" were sent to our
// store page, "No Sec-Fetch-Site" to the store's own site without an affiliate
// link (lib/click-guard.ts). Data: lib/admin-clicks.ts.

import type { ClickSummary, CountryCount } from "@/lib/click-summary";
import { REPEAT_WINDOW_MINUTES } from "@/lib/click-repeat";

const VERDICT_ROWS = [
  { key: "human", label: "People", hint: "sent to the network" },
  { key: "bot", label: "Robots", hint: "known bot User-Agent" },
  {
    key: "not-from-page",
    label: "Not from our page",
    hint: "no same-site click",
  },
  {
    key: "no-fetch-site",
    label: "No Sec-Fetch-Site",
    hint: "sent to the store's own site",
  },
] as const;

const KIND_LABELS = [
  { kind: "coupon", one: "coupon", many: "coupons" },
  { kind: "link", one: "guide product", many: "guide products" },
  { kind: "banner", one: "banner", many: "banners" },
] as const;

function percent(part: number, total: number): string {
  return total > 0 ? `${Math.round((part / total) * 100)}%` : "—";
}

function CountryList({
  title,
  countries,
}: {
  title: string;
  countries: readonly CountryCount[];
}) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-ink/60">{title}</p>
      {countries.length === 0 ? (
        <p className="text-xs text-ink/40">none</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {countries.map(({ country, clicks }) => (
            <li
              key={country ?? "unknown"}
              className="rounded-full bg-paper px-2 py-0.5 font-mono text-xs text-ink"
            >
              {country ?? "??"} {clicks}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ClickLogCard({
  summary,
  days,
}: {
  summary: ClickSummary;
  days: number;
}) {
  const kinds = KIND_LABELS.map(({ kind, one, many }) => {
    const count = summary.humanByKind[kind];
    return `${count} ${count === 1 ? one : many}`;
  }).join(" · ");

  return (
    <section
      aria-label="Outbound clicks"
      className="rounded-2xl border border-line bg-white p-5"
    >
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="font-display text-base font-black text-ink">
          Outbound clicks
          <span className="ml-2 font-mono text-sm font-normal text-ink/40">
            {summary.total}
          </span>
        </h3>
        <p className="text-xs text-ink/50">last {days} days, /api/go</p>
      </div>

      <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {VERDICT_ROWS.map(({ key, label, hint }) => (
          <div key={key}>
            <dt className="text-xs text-ink/60">{label}</dt>
            <dd className="font-display text-2xl font-black text-ink">
              {summary.byVerdict[key]}
              <span className="ml-1.5 font-mono text-xs font-normal text-ink/50">
                {percent(summary.byVerdict[key], summary.total)}
              </span>
            </dd>
            <dd className="text-xs text-ink/40">{hint}</dd>
          </div>
        ))}
      </dl>

      <p className="mb-4 text-xs text-ink/60">
        People clicked: {kinds}
        {summary.ownClicks > 0 &&
          ` · Your own clicks (signed in): ${summary.ownClicks}, not counted`}
        {summary.repeatClicks > 0 &&
          ` · Repeat clicks within ${REPEAT_WINDOW_MINUTES} min: ${summary.repeatClicks}, not counted`}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <CountryList
          title="People by country"
          countries={summary.humanCountries}
        />
        <CountryList
          title="Stopped by country"
          countries={summary.stoppedCountries}
        />
      </div>
    </section>
  );
}
