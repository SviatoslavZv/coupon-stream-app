import { submitAllPagesToIndexNow } from "@/lib/actions/indexnow";

/** Dashboard card with one button: tell search engines about every page of the site. */
export default function IndexNowCard() {
  return (
    <details className="rounded-2xl border border-line bg-white p-4 text-sm text-ink">
      <summary className="cursor-pointer font-semibold">
        Search engines: send all pages to IndexNow
      </summary>
      <p className="mt-3 text-ink/70">
        Every night the site tells Bing, Yandex and other IndexNow search
        engines which pages changed. Use this button once after setup, or after
        a big change across the site. Google doesn&apos;t use IndexNow; it reads
        the sitemap.
      </p>
      <form action={submitAllPagesToIndexNow} className="mt-3">
        <button
          type="submit"
          className="cursor-pointer rounded-full bg-coupon-dark px-4 py-2 text-sm font-bold text-white transition hover:bg-coupon"
        >
          Send all pages
        </button>
      </form>
    </details>
  );
}
