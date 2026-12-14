// lib/discount-rank.ts

// Which discount label is the best one to show for a store.
// Labels are text ("UP TO 60% OFF", "$50 OFF", "FREE SHIPPING"), so each one is turned
// into a rank: a few numbers that compare the way a shopper would.

/** Higher kinds come first: any percent beats any dollar amount, which beats the rest. */
const KIND = {
  other: 0,
  dollars: 1,
  percent: 2,
} as const;

interface DiscountRank {
  kind: (typeof KIND)[keyof typeof KIND];
  /** The size of the discount within its kind: percent or dollars */
  amount: number;
  /** 1 for a sure discount, 0 for "up to": on equal amounts the sure one wins */
  sure: 0 | 1;
}

const PERCENT_PATTERN = /(\d{1,3}(?:\.\d+)?)\s*%/;
const DOLLAR_PATTERN = /\$\s*(\d[\d,]*(?:\.\d+)?)/;
const UP_TO_PATTERN = /\bup\s+to\b/i;
const BOGO_PATTERN = /\bbogo\b|buy one,? get one/i;

export function discountRank(label: string): DiscountRank {
  const sure = UP_TO_PATTERN.test(label) ? 0 : 1;

  const percent = label.match(PERCENT_PATTERN)?.[1];
  if (percent) {
    // "BOGO 50% OFF" is 50% off the second item only: about 25% off the pair
    const share = BOGO_PATTERN.test(label) ? 0.5 : 1;
    return { kind: KIND.percent, amount: Number(percent) * share, sure };
  }

  const dollars = label.match(DOLLAR_PATTERN)?.[1];
  if (dollars) {
    return {
      kind: KIND.dollars,
      amount: Number(dollars.replace(/,/g, "")),
      sure,
    };
  }

  return { kind: KIND.other, amount: 0, sure };
}

/** For Array.sort: a negative number when label a is the better discount. */
export function compareDiscountLabels(a: string, b: string): number {
  const rankA = discountRank(a);
  const rankB = discountRank(b);
  return (
    rankB.kind - rankA.kind ||
    rankB.amount - rankA.amount ||
    rankB.sure - rankA.sure
  );
}

/** The best label of the list, or undefined when the list is empty. */
export function bestDiscountLabel(
  labels: readonly string[],
): string | undefined {
  return [...labels].sort(compareDiscountLabels)[0];
}
