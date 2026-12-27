// lib/organization.ts
//
// Who stands behind the site, as schema.org describes it: one Organization,
// used by the home page (with WebSite), About and Contact. Search engines and
// affiliate networks read it to tie the site, its addresses and its profiles
// together.

import {
  CONTACT_EMAIL,
  PARTNERS_EMAIL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  SOCIAL_PROFILES,
} from "@/lib/constants/site";

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export function organizationJsonLd() {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    description: SITE_DESCRIPTION,
    email: CONTACT_EMAIL,
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: CONTACT_EMAIL,
        availableLanguage: "English",
      },
      {
        "@type": "ContactPoint",
        contactType: "partnerships",
        email: PARTNERS_EMAIL,
        availableLanguage: "English",
      },
    ],
    ...(SOCIAL_PROFILES.length > 0
      ? { sameAs: SOCIAL_PROFILES.map((profile) => profile.url) }
      : {}),
  };
}
