// app/(site)/cookie-policy/page.tsx
//
// Lists only the cookies the site really sets (code as of 11107e2): change the
// text together with the code, and the date in LEGAL_PAGES_UPDATED with the text.

import Link from "next/link";
import {
  ContactEmailLink,
  LEGAL_LINK_CLASS,
  LegalList,
  LegalPage,
  LegalSection,
} from "@/components/legal/LegalPage";

const GA_OPT_OUT_URL = "https://tools.google.com/dlpage/gaoptout";
const MICROSOFT_PRIVACY_URL = "https://privacy.microsoft.com/privacystatement";
const SOVRN_PRIVACY_URL = "https://www.sovrn.com/privacy-policy/";

function OutsideLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} className={LEGAL_LINK_CLASS}>
      {children}
    </a>
  );
}

export default function CookiePolicyPage() {
  return (
    <LegalPage path="/cookie-policy" title="Cookie Policy">
      <LegalSection title="1. What cookies are">
        <p>
          Cookies are small text files that a website stores in your browser.
          Some are needed for a site to work; others help the site owner
          understand how the site is used. This policy lists the cookies used on
          CouponCreek. For everything else about your information, see our{" "}
          <Link href="/privacy-policy" className={LEGAL_LINK_CLASS}>
            Privacy Policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="2. Cookies set by CouponCreek">
        <LegalList>
          <li>
            <strong>cc_go_*</strong> (necessary). Set when you press a button
            that takes you to a store. It lives for 10 minutes, is sent only to
            our redirect address (/api/go), and contains just &quot;1&quot;,
            with no information about you. It lets us count a repeat press of
            the same button once.
          </li>
          <li>
            <strong>Administrator sign-in cookies</strong> (necessary). Used
            only when the site administrator signs in to manage the site.
            Visitors never get them.
          </li>
        </LegalList>
        <p className="mt-3">
          Our own analytics (Vercel Web Analytics and Speed Insights) use no
          cookies.
        </p>
      </LegalSection>

      <LegalSection title="3. Analytics cookies (outside Europe only)">
        <p>
          These cookies are set only if your browser&apos;s time zone is outside
          Europe. If it is in Europe or cannot be read, these tools do not load
          and set no cookies.
        </p>
        <div className="mt-3">
          <LegalList>
            <li>
              <strong>Google Analytics</strong> (_ga, _ga_*): help us understand
              how visitors use the site. Provided by Google; you can opt out
              with the{" "}
              <OutsideLink href={GA_OPT_OUT_URL}>
                Google Analytics Opt-out Browser Add-on
              </OutsideLink>
              .
            </li>
            <li>
              <strong>Microsoft Clarity</strong> (_clck, _clsk on our domain,
              and cookies on Microsoft domains such as CLID and MUID): help us
              see how pages are used through heatmaps and session replays.
              Provided by Microsoft; see the{" "}
              <OutsideLink href={MICROSOFT_PRIVACY_URL}>
                Microsoft Privacy Statement
              </OutsideLink>
              .
            </li>
          </LegalList>
        </div>
        <p className="mt-3">
          How long these cookies last is set by Google and Microsoft.
        </p>
      </LegalSection>

      <LegalSection title="4. Cookies set by stores and affiliate networks">
        <p>
          When you click through to a store, you may pass through an affiliate
          network, for example CJ, Rakuten Advertising or Impact, PartnerBoost
          on CJ, or Sovrn Commerce. If your browser&apos;s time zone is outside
          Europe, some store banners on our pages are loaded from affiliate
          networks, which may count the view and set their own cookies on their
          own domains even if you do not click. In Europe these banners are not
          shown. These companies, and the store itself, may set their own
          cookies on their own domains to record the visit and any purchase, so
          the store can credit us with the sale. We do not control these
          cookies; they are covered by those companies&apos; own policies. You
          can read Sovrn&apos;s at{" "}
          <OutsideLink href={SOVRN_PRIVACY_URL}>
            sovrn.com/privacy-policy
          </OutsideLink>
          .
        </p>
      </LegalSection>

      <LegalSection title="5. Managing cookies">
        <p>
          You can block or delete cookies in your browser settings. Blocking our
          necessary cookie does not stop the site from working; a repeat press
          of a button may simply be counted twice. Blocking cookies on store and
          network domains may stop the store from crediting us with your
          purchase, but it does not change the price you pay.
        </p>
      </LegalSection>

      <LegalSection title="6. Contact">
        <p>
          Questions about cookies: <ContactEmailLink />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
