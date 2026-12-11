import { submitAllPagesToIndexNow } from "@/lib/actions/indexnow";
import { buttonClass } from "@/components/ui/button-styles";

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
          className={buttonClass("primary", "md", "cursor-pointer")}
        >
          Send all pages
        </button>
      </form>
    </details>
  );
}
