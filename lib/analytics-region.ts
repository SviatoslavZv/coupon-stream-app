// lib/analytics-region.ts
//
// Google Analytics and Microsoft Clarity set cookies. In the EU and the UK such
// cookies need a "yes" first, which means a consent banner. Our visitors are
// mostly in the US, so instead of a banner we simply do not load those two in
// Europe: nothing is set there, so there is nothing to agree to. Vercel
// Analytics and Speed Insights set no cookies and still count every visitor.
//
// Our pages are the same static HTML for everyone, so the server cannot tell the
// country. The browser's time zone can, at no cost: every Europe/* zone, and the
// Atlantic and Cyprus zones of EU countries, counts as Europe. That also leaves
// out a few visitors outside the EU, such as Ukraine or Switzerland, and an
// unknown zone: the safe side.

const EU_OUTSIDE_EUROPE_ZONES = new Set([
  "Atlantic/Canary",
  "Atlantic/Madeira",
  "Atlantic/Azores",
  "Atlantic/Reykjavik",
  "Atlantic/Faroe",
  "Arctic/Longyearbyen",
  "Asia/Nicosia",
  "Asia/Famagusta",
]);

/** May GA and Clarity load for a visitor in this time zone? Europe or unknown → no */
export function mayLoadCookieAnalytics(timeZone: string | undefined): boolean {
  if (!timeZone) return false;
  return !(
    timeZone.startsWith("Europe/") || EU_OUTSIDE_EUROPE_ZONES.has(timeZone)
  );
}
