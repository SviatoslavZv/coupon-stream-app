// lib/network-offer.test.ts

import { describe, expect, it } from "vitest";
import {
  findCouponCode,
  findOfferStore,
  guessDiscountLabel,
  parseNetworkOffer,
  pricesFromText,
} from "@/lib/network-offer";

// A fixed "today", so the tests give the same result on any day
const TODAY = new Date("2026-12-04T12:00:00Z");
const BRANDS = ["Sachin and Babi", "DKNY", "Calvin Klein"];
const STORES = [
  {
    id: "sachin",
    name: "Sachin and Babi",
    websiteUrl: "https://www.sachinandbabi.com",
  },
  { id: "unice", name: "UNice", websiteUrl: "https://www.unice.com" },
  { id: "untilgone", name: "UntilGone", websiteUrl: "https://untilgone.com" },
  { id: "zulily", name: "Zulily", websiteUrl: "https://www.zulily.com" },
];

// Real cards from December 4, 2026
const SACHIN_RAKUTEN_CARD = `Sachin and Babi
MID 52872
Partnered
Link ID: 36
Sachin Babi | Merry Sale - 30% Off Select Styles | Code: MERRY30
Start
Dec 2, 2026 5:00 GMT
End
Dec 31, 2026 5:00 GMT
<a href="https://click.linksynergy.com/fs-bin/click?id=trUnQrHBRso&amp;offerid=1608634.36&amp;type=3&amp;subid=0">Sachin Babi | Merry Sale - 30% Off Select Styles | Code: MERRY30</a>`;

const UNICE_CJ_CARD = `17400357
UNice (5824323)
Up To $150 OFF With Code: CYBER
https://m.unice.com/
Available:
30-Nov-2026
to 7-Dec-2026
<a href="https://www.dpbolvw.net/click-101847176-17400357" target="_top">shop now</a>`;

// The card of link 17402189 with the HTML of link 17402190
const MIXED_UP_CJ_CARD = `17402189
UntilGone (6185946)
USB Constant-Temp Pet Heating Mat
https://untilgone.com/products/usb-constant-temp-pet-heating-mat.html
Schedule:
25-Nov-2026 to 10-Dec-2026
<a href="https://www.kqzyfj.com/click-101847176-17402190" target="_top">Women's Faux Fur Lined Mid-Calf Snow Boots</a>`;

describe("parseNetworkOffer", () => {
  it("reads a Rakuten card and keeps the code out of the text", () => {
    const offer = parseNetworkOffer(SACHIN_RAKUTEN_CARD, BRANDS, TODAY);

    expect(offer.network).toBe("rakuten");
    expect(offer.linkId).toBe("36");
    expect(offer.text).toBe("Merry Sale - 30% Off Select Styles");
    expect(offer.discountLabel).toBe("30% OFF");
    expect(offer.code).toBe("MERRY30");
    expect(offer.startsOn).toBe("2026-12-02");
    expect(offer.expiresAt).toBe("2026-12-30");
    expect(offer.warnings).toEqual([]);
    expect(findOfferStore(offer, STORES)?.id).toBe("sachin");
  });

  it('reads a CJ card with "Available … to …" on two lines', () => {
    const offer = parseNetworkOffer(UNICE_CJ_CARD, BRANDS, TODAY);

    expect(offer.network).toBe("cj");
    expect(offer.text).toBe("Up To $150 OFF");
    expect(offer.discountLabel).toBe("UP TO $150 OFF");
    expect(offer.code).toBe("CYBER");
    expect(offer.expiresAt).toBe("2026-12-06");
    expect(offer.warnings).toEqual([]);
    // m.unice.com is a subdomain of the store's site
    expect(findOfferStore(offer, STORES)?.id).toBe("unice");
  });

  it("warns when the link belongs to another card", () => {
    const offer = parseNetworkOffer(MIXED_UP_CJ_CARD, BRANDS, TODAY);

    expect(offer.warnings).toContain(
      'The link is for Link ID 17402190, but the card is Link ID 17402189. Copy "Get link" from this card.',
    );
    expect(findOfferStore(offer, STORES)?.id).toBe("untilgone");
  });

  it("finds the store by name when the destination address is broken", () => {
    const offer = {
      ...parseNetworkOffer(SACHIN_RAKUTEN_CARD, BRANDS, TODAY),
      destinationUrl: "https://[broken",
    };

    expect(() => findOfferStore(offer, STORES)).not.toThrow();
    expect(findOfferStore(offer, STORES)?.id).toBe("sachin");
  });

  it("finds the store and brand of a Rakuten deep link from the page inside it", () => {
    const offer = parseNetworkOffer(
      '<a href="https://click.linksynergy.com/deeplink?id=trUnQrHBRso&mid=54167&murl=https%3A%2F%2Fwww.zulily.com%2Fproducts%2Fdkny-sheath-dress-21">DKNY Sheath Dress Up to 80% off</a>',
      BRANDS,
      TODAY,
    );

    expect(offer.destinationUrl).toBe(
      "https://www.zulily.com/products/dkny-sheath-dress-21",
    );
    expect(findOfferStore(offer, STORES)?.id).toBe("zulily");
    expect(offer.brand).toBe("DKNY");
  });

  it("asks for the link when only the card text is pasted", () => {
    const offer = parseNetworkOffer(
      "Link ID: 36\nExtra 20% off",
      BRANDS,
      TODAY,
    );

    expect(offer.warnings).toContain(
      'No link found: paste the HTML from "Get link" as well.',
    );
  });
});

describe("guessDiscountLabel", () => {
  it.each([
    ["Take 25% off sitewide", "25% OFF"],
    ["Save 30% on boots", "30% OFF"],
    ["Up to 60% off women's boots", "UP TO 60% OFF"],
    ["Extra 20% off clearance", "EXTRA 20% OFF"],
    ["$25 off $100+", "$25 OFF"],
    ["Up To $150 OFF", "UP TO $150 OFF"],
    ["Free shipping on orders $45+", "FREE SHIPPING"],
    ["Buy one, get one 50% off", "BOGO 50% OFF"],
    ["BOGO free on socks", "BOGO"],
  ])("%s → %s", (text, label) => {
    expect(guessDiscountLabel(text)).toBe(label);
  });

  it("does not take reward points for a discount", () => {
    expect(guessDiscountLabel("Earn 30% back in rewards")).toBeNull();
  });
});

describe("pricesFromText", () => {
  it('reads "Now $342 (Reg $570)"', () => {
    expect(pricesFromText("48% off Fendi bag. Now $342 (Reg $570)")).toEqual({
      now: 342,
      regular: 570,
    });
  });

  it("returns null when one of the prices is missing", () => {
    expect(pricesFromText("Now $342")).toBeNull();
  });
});

describe("findCouponCode", () => {
  it.each([
    ["Use code SAVE20 at checkout", "SAVE20"],
    ["Code: n2580", "n2580"],
    ["Use code Merry30 at checkout", "Merry30"],
    ["Sachin Babi | Merry Sale | Code: MERRY30", "MERRY30"],
  ])("%s → %s", (text, code) => {
    expect(findCouponCode(text)).toBe(code);
  });

  it('ignores "no code needed"', () => {
    expect(findCouponCode("Prices as marked, no code needed")).toBeNull();
  });
});
