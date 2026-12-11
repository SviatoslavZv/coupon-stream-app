import { bookmarkletHref } from "@/lib/bookmarklet";
import { buttonClass } from "@/components/ui/button-styles";

/**
 * React refuses to render javascript: links (they are a common attack),
 * so this one link is written as plain HTML. Its code is our own constant, never user input.
 */
export default function BookmarkletCard() {
  const link = `<a href="${bookmarkletHref()}" class="${buttonClass("primary", "md", "cursor-grab")}">＋ Send to CouponCreek</a>`;

  return (
    <details className="rounded-2xl border border-line bg-white p-4 text-sm text-ink">
      <summary className="cursor-pointer font-semibold">
        Browser button: send a product page here in one click
      </summary>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-ink/70">
        <li>Show the bookmarks bar: Ctrl+Shift+B.</li>
        <li>Drag this button onto the bookmarks bar:</li>
      </ol>
      <div className="my-3" dangerouslySetInnerHTML={{ __html: link }} />
      <p className="text-ink/70">
        Then, on a product page of any of our stores or Amazon, click the
        bookmark. This admin opens in a new tab with the store, the address, the
        title and the picture already filled in. If the product is on sale in US
        dollars, you can also open a ready sale coupon for it.
      </p>
      <p className="mt-2 text-ink/70">
        When the button gets new features, delete the old bookmark and drag this
        one again: a bookmark keeps the code it was created with.
      </p>
    </details>
  );
}
