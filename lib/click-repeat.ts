// lib/click-repeat.ts
//
// A person often clicks the same "Get Deal" twice: a double click, or a second
// press while the new tab is still opening (28.12: two rows 0.9 s apart). The
// networks count such repeats once, and so do we: after a counted click the
// browser keeps a small cookie for that coupon, link or banner, sent only back
// to /api/go. A click while it is there still goes to the store, but is logged
// as "repeat": no extra coupon use, not one more person on the clicks tile.
// The cookie holds no person, only "this was clicked a moment ago".

import type { ClickVerdict } from "@/lib/click-guard";
import type { ClickTarget } from "@/lib/click-target";

/** How long a click is remembered: long enough for a second press, short for a real return */
export const REPEAT_WINDOW_SECONDS = 600;
export const REPEAT_WINDOW_MINUTES = REPEAT_WINDOW_SECONDS / 60;

/** Only /api/go reads it: the cookie never travels with a page request */
export const REPEAT_COOKIE_PATH = "/api/go";

const COOKIE_PREFIX = "cc_go_";
const MAX_KEY_LENGTH = 100;

/** Keeps the characters a cookie name allows; a made-up slug cannot break the header */
function safeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, MAX_KEY_LENGTH);
}

/** One cookie per thing clicked: a coupon, a guide link, a store's banner */
export function repeatCookieName(
  storeSlug: string,
  target: ClickTarget,
): string {
  switch (target.kind) {
    case "coupon":
      return `${COOKIE_PREFIX}c_${safeKey(target.couponId ?? storeSlug)}`;
    case "link":
      return `${COOKIE_PREFIX}l_${safeKey(target.linkId)}`;
    case "banner":
      return `${COOKIE_PREFIX}b_${safeKey(storeSlug)}`;
  }
}

/** A person's click on something clicked a moment ago is a repeat; every other verdict stays */
export function markRepeatClick(
  verdict: ClickVerdict,
  clickedRecently: boolean,
): ClickVerdict {
  return clickedRecently && verdict === "human" ? "repeat" : verdict;
}
