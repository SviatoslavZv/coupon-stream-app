// lib/bookmarklet.ts

import { ADMIN_ROUTES } from "@/lib/constants/admin";
import { STORE_PRODUCT_PREFILL_PARAMS as PARAMS } from "@/lib/schemas/store-products";
import { SITE_URL } from "@/lib/constants/site";

/**
 * Code of the "Send to CouponCreek" bookmark. It runs on the product page you are viewing
 * and opens our Quick add page in a new tab. Your browser reads the page, so stores have nothing to block.
 *
 * What it reads:
 * - address, og:title and og:image of any page;
 * - on Shopify stores: the product from /products/<handle>.js — title, brand (vendor),
 *   price and compare-at price of the chosen size or color, and the currency the page shows;
 * - on other stores: the Product block of the page's ld+json (name, brand, price, list price).
 *   A ProductGroup (one model in several colors, like Famous Footwear) gives the name and brand,
 *   and the price comes from the variant whose address is the page you are on.
 */
export function bookmarkletHref(): string {
  const target = `${SITE_URL}${ADMIN_ROUTES.quickAdd}`;

  // No // comments inside the code below: it becomes one line, and // would cut off everything after it.
  // The new tab is opened first, before any await: browsers block window.open that comes later.
  // Image: same rule as lib/product-meta.ts, prefer og:image:secure_url and upgrade http to https.
  // Shopify prices in .js are in cents; ld+json prices are in dollars.
  const code = `(async () => {
    const tab = window.open("about:blank", "_blank");
    const meta = (key) =>
      document.querySelector('meta[property="' + key + '"], meta[name="' + key + '"]')?.content?.trim() || "";
    const rawImage = meta("og:image:secure_url") || meta("og:image") || meta("twitter:image");
    const image = rawImage ? new URL(rawImage, location.href) : null;
    if (image && image.protocol === "http:") image.protocol = "https:";
    const found = {
      ${PARAMS.url}: location.href,
      ${PARAMS.title}: meta("og:title") || document.title,
      ${PARAMS.image}: image && image.protocol === "https:" ? image.href : "",
      ${PARAMS.brand}: "",
      ${PARAMS.price}: "",
      ${PARAMS.was}: "",
      ${PARAMS.currency}: "",
    };
    const handle = location.pathname.match(/\\/products\\/([^/?#]+)/)?.[1];
    if (window.Shopify && handle) {
      try {
        const product = await (await fetch("/products/" + handle + ".js")).json();
        const wanted = new URLSearchParams(location.search).get("variant");
        const variant =
          product.variants.find((v) => String(v.id) === wanted) ||
          product.variants.find((v) => v.available) ||
          product.variants[0];
        found.${PARAMS.title} = product.title || found.${PARAMS.title};
        found.${PARAMS.brand} = product.vendor || "";
        found.${PARAMS.price} = variant ? String(variant.price / 100) : "";
        found.${PARAMS.was} = variant && variant.compare_at_price ? String(variant.compare_at_price / 100) : "";
        found.${PARAMS.currency} = window.Shopify.currency?.active || "";
      } catch (error) {}
    } else {
      const items = [];
      const collect = (node) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) return node.forEach(collect);
        items.push(node);
        collect(node["@graph"]);
      };
      document.querySelectorAll('script[type="application/ld+json"]').forEach((script) => {
        try { collect(JSON.parse(script.textContent)); } catch (error) {}
      });
      const product = items.find((item) =>
        [].concat(item["@type"]).some((type) => type === "Product" || type === "ProductGroup"));
      const variant = [].concat(product?.hasVariant || []).find((item) => {
        const offerUrl = [].concat(item.offers || [])[0]?.url;
        return offerUrl && new URL(offerUrl, location.href).pathname === location.pathname;
      });
      const offer = product ? [].concat((variant || product).offers || [])[0] : null;
      if (product) {
        found.${PARAMS.title} = product.name || found.${PARAMS.title};
        found.${PARAMS.brand} = typeof product.brand === "string" ? product.brand : product.brand?.name || "";
      }
      if (offer) {
        const listPrice = [].concat(offer.priceSpecification || []).find((spec) =>
          /ListPrice|StrikethroughPrice/.test(String(spec.priceType)));
        found.${PARAMS.price} = String(offer.price ?? offer.lowPrice ?? "");
        found.${PARAMS.was} = listPrice ? String(listPrice.price) : "";
        found.${PARAMS.currency} = offer.priceCurrency || "";
      }
    }
    const address = ${JSON.stringify(target)} + "?" + new URLSearchParams(found).toString();
    if (tab) tab.location.href = address; else location.href = address;
  })();`;

  // One line, so the browser keeps the whole code in the bookmark address
  return `javascript:${encodeURIComponent(code.replace(/\s+/g, " "))}`;
}
