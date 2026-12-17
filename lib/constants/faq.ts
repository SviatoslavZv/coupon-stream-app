import { pluralize } from "@/lib/utils";

export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Questions and answers for a store page. Codes are mentioned only when the store
 * has a live code (hasCode); otherwise the same questions are asked about coupons
 * and deals, so the page never promises a code it does not have.
 */
export function getStoreFaq(
  storeName: string,
  offerCount: number,
  hasCode: boolean,
): FaqItem[] {
  return [
    hasCode
      ? {
          question: `How do I apply a ${storeName} promo code?`,
          answer: `To use a promo code for ${storeName}, copy the discount code from CouponCreek, head to ${storeName}'s official website, and paste it into the promo code or coupon field during checkout. Your order total will automatically update.`,
        }
      : {
          question: `How do I use a ${storeName} coupon?`,
          answer: `Click the button on the offer to open ${storeName}'s official website. Sales and deals apply there as described on the deal card, with no code to enter.`,
        },
    {
      question: `Are the ${storeName} coupons on CouponCreek free to use?`,
      answer: `Yes, all ${storeName} coupons and deals on CouponCreek are 100% free to use. Every offer is picked by hand, and deals we have checked show the date of the last check on the deal card.`,
    },
    hasCode
      ? {
          question: `Why is my ${storeName} promo code not working?`,
          answer: `Promo codes may fail if they have expired, require a minimum spend amount, or apply only to specific product categories. Always check the terms listed on the deal card or try another active offer from our list.`,
        }
      : {
          question: `Why don't I see the discount at ${storeName}?`,
          answer: `Sales can end early, sell out, or cover only some products and sizes. Always check the terms listed on the deal card or try another active offer from our list.`,
        },
    {
      question: `How many active offers are available for ${storeName} right now?`,
      answer: `Currently, CouponCreek features ${pluralize(offerCount, "active offer")} for ${storeName}.`,
    },
  ];
}
