# Network API fixtures

Real answers of the CJ and Rakuten APIs, saved on 2026-12-22 by
`scripts/network-samples.mjs` and cut down to a few records each. The import
code of stage C is tested against them, so tests never call the networks.

Our publisher IDs are replaced: the CJ website ID with `1234567`, the Rakuten
publisher ID in click URLs with `PUBLISHERID`. Everything else is as the
networks sent it, including their quirks (the string `null` for empty CJ
fields, two date formats, codes inside descriptions).

| File | API | One record |
|---|---|---|
| `cj-advertisers-joined.xml` | CJ Advertiser Lookup, `advertiser-ids=joined` | `<advertiser>` |
| `cj-links.xml` | CJ Link Search: a banner, a text link and an evergreen link | `<link>` |
| `cj-links-coupons.xml` | CJ Link Search, `promotion-type=coupon` | `<link>` |
| `rakuten-coupons.xml` | Rakuten Coupon API 1.0 | `<link>` |
| `rakuten-merchants-approved.xml` | Rakuten Link Locator, `getMerchByAppStatus/approved` | `<ns1:return>` |
| `rakuten-partnerships.json` | Rakuten Partnerships API v1 | `partnerships[]` |
