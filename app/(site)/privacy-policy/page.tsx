// app/(site)/privacy-policy/page.tsx
//
// Describes only what the site really does (code as of 11107e2): change the text
// together with the code, and the date in LEGAL_PAGES_UPDATED with the text.

import {
  ContactEmailLink,
  LEGAL_LINK_CLASS,
  LegalList,
  LegalPage,
  LegalSection,
  LegalSubsection,
} from "@/components/legal/LegalPage";
import { PARTNERS_EMAIL } from "@/lib/constants/site";

const GOOGLE_PARTNER_SITES_URL =
  "https://policies.google.com/technologies/partner-sites";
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

export default function PrivacyPolicyPage() {
  return (
    <LegalPage path="/privacy-policy" title="Privacy Policy">
      <LegalSection title="1. Who we are">
        <p>
          CouponCreek (couponcreek.com, &quot;we&quot;, &quot;us&quot;) is an
          independent website that lists coupon codes, sales and shopping guides
          for fashion, shoes, accessories, beauty, home and gifts. This policy
          explains what information we collect when you use the site, how we use
          it and the choices you have. You can use CouponCreek without creating
          an account.
        </p>
      </LegalSection>

      <LegalSection title="2. Information we collect">
        <LegalSubsection title="Information you send us">
          <p>
            If you email us at <ContactEmailLink /> or{" "}
            <a href={`mailto:${PARTNERS_EMAIL}`} className={LEGAL_LINK_CLASS}>
              {PARTNERS_EMAIL}
            </a>
            , we receive your email address, your name if you include it, and
            whatever you write. We use it only to reply to you and to fix what
            you reported.
          </p>
        </LegalSubsection>

        <LegalSubsection title="Information collected automatically">
          <LegalList>
            <li>
              <strong>
                Site analytics (Vercel Web Analytics and Speed Insights).
              </strong>{" "}
              These tools do not use cookies. They record which pages are
              visited and how fast they load, in an aggregated form, so we can
              see what works on the site.
            </li>
            <li>
              <strong>Google Analytics and Microsoft Clarity.</strong> We use
              these tools only for visitors whose browser time zone is outside
              Europe (see section 4). They use cookies and record how the site
              is used: pages viewed, clicks, scrolling, device and browser type,
              approximate location and similar technical data. Microsoft Clarity
              also records how you interact with a page (mouse movements, clicks
              and scrolling) as heatmaps and session replays, which help us find
              parts of a page that are confusing or broken. CouponCreek has no
              forms that ask for personal details, so recordings do not contain
              them.
            </li>
            <li>
              <strong>Clicks to stores.</strong> When you press a button that
              takes you to a store, our server records a short entry: which
              store and which kind of link it was (coupon, store link or
              banner), the country (two letters, provided by our hosting
              provider), the device type (mobile or desktop), and technical
              signals we use to tell real visits from automated traffic. We do
              not store your IP address or your browser&apos;s user agent in
              this record. These entries are deleted automatically after 30
              days.
            </li>
            <li>
              <strong>Server logs.</strong> Like every website, our hosting
              provider processes your IP address and basic request data to
              deliver pages and protect the site from abuse.
            </li>
            <li>
              <strong>Images from other websites.</strong> Coupon images and
              product photos in our shopping guides load directly from the
              servers of the stores and Amazon. When your browser loads them,
              those companies receive your IP address and basic browser
              information, as with any web request. If your browser&apos;s time
              zone is outside Europe, some store pages also show store banners
              loaded from affiliate networks such as CJ; these banners count how
              often they are shown, and the network may set its own cookie on
              its own domain. Store logos are served from our own servers. We do
              not receive information that these companies collect.
            </li>
          </LegalList>
        </LegalSubsection>

        <p className="mt-3">
          We do not ask for, and do not want, payment details or sensitive
          information. Purchases happen on the store&apos;s website, not on
          CouponCreek.
        </p>
      </LegalSection>

      <LegalSection title="3. How we use information">
        <LegalList>
          <li>To run the site and send you to the store or offer you chose.</li>
          <li>
            To understand which pages, stores and offers are useful, and to fix
            problems.
          </li>
          <li>
            To tell real visits from automated traffic and protect the site.
          </li>
          <li>
            To count clicks to stores fairly: a repeat press of the same button
            within a few minutes is counted once.
          </li>
          <li>To reply to your emails.</li>
        </LegalList>
        <p className="mt-3">
          We do not sell your personal information for money, we do not show ads
          on CouponCreek, and we do not build advertising profiles of our
          visitors.
        </p>
      </LegalSection>

      <LegalSection title="4. Analytics: Google Analytics and Microsoft Clarity">
        <p>
          Google Analytics and Microsoft Clarity load only if your
          browser&apos;s time zone is outside Europe. Your browser checks this
          on your device; the time zone is not sent to us for this purpose. If
          your browser&apos;s time zone is in Europe or cannot be read, these
          tools do not load and set no cookies. The same check decides whether
          store banners from affiliate networks are shown (see section 2).
        </p>
        <div className="mt-3">
          <LegalList>
            <li>
              <strong>Google Analytics</strong> is provided by Google. You can
              read how Google uses information from sites that use its services
              at{" "}
              <OutsideLink href={GOOGLE_PARTNER_SITES_URL}>
                policies.google.com/technologies/partner-sites
              </OutsideLink>
              . You can stop Google Analytics from collecting data about your
              visits on all websites with the{" "}
              <OutsideLink href={GA_OPT_OUT_URL}>
                Google Analytics Opt-out Browser Add-on
              </OutsideLink>
              .
            </li>
            <li>
              <strong>Microsoft Clarity</strong> is provided by Microsoft. We
              partner with Microsoft Clarity to see how you use and interact
              with our website through behavioral metrics, heatmaps and session
              replay, so we can improve it. Microsoft&apos;s use of this data is
              described in the{" "}
              <OutsideLink href={MICROSOFT_PRIVACY_URL}>
                Microsoft Privacy Statement
              </OutsideLink>
              .
            </li>
          </LegalList>
        </div>
      </LegalSection>

      <LegalSection title="5. Affiliate links and partners">
        <p>
          CouponCreek earns a commission from some stores when you buy through
          our links. This does not change the price you pay.
        </p>
        <p className="mt-3">
          When you click a link or button that takes you to a store, you may
          pass through the tracking link of an affiliate network, for example
          CJ, Rakuten Advertising or Impact, or PartnerBoost, a CJ program for
          products sold on Amazon by participating sellers. When a store we link
          to has no program with us, the link may pass through a service called
          Sovrn Commerce. These companies may set their own cookies on their own
          domains and record your click and any purchase, so the store can
          credit us with the sale. They act under their own privacy policies.
          You can read Sovrn&apos;s at{" "}
          <OutsideLink href={SOVRN_PRIVACY_URL}>
            sovrn.com/privacy-policy
          </OutsideLink>
          .
        </p>
        <p className="mt-3">
          We do not receive your name, address or payment details from stores or
          networks. Their reports show us only aggregated information, such as
          the number of clicks and sales and the commission earned.
        </p>
      </LegalSection>

      <LegalSection title="6. Who we share information with">
        <p>
          We share information only with service providers that help us run the
          site: our hosting provider (Vercel), our database provider (Supabase),
          and the analytics providers named above. They process it on our
          behalf. Affiliate networks receive your click when you choose to visit
          a store, as described in section 5. We may also disclose information
          if the law requires it. Companies whose images appear on our pages
          receive the request for that image, as described in section 2.
        </p>
      </LegalSection>

      <LegalSection title="7. How long we keep information">
        <LegalList>
          <li>Click records: 30 days, then deleted automatically.</li>
          <li>
            Emails: as long as we need them to answer and follow up, then
            deleted.
          </li>
          <li>
            Data held by analytics providers: according to the retention
            settings of each service.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="8. Your choices and rights">
        <LegalList>
          <li>
            You can block or delete cookies in your browser settings, and use
            the Google Analytics Opt-out Browser Add-on.
          </li>
          <li>
            Depending on where you live, including some US states such as
            California, you may have the right to ask what personal information
            we hold about you, to ask us to correct or delete it, and to opt out
            of its sale or sharing. We do not sell personal information for
            money. To make a request, email us at <ContactEmailLink />. We will
            not treat you differently for making a request.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="9. Children">
        <p>
          CouponCreek is not directed to children, and we do not knowingly
          collect personal information from children under 13. If you believe a
          child has sent us personal information, email us and we will delete
          it.
        </p>
      </LegalSection>

      <LegalSection title="10. Where information is processed">
        <p>
          Our service providers may process information in the United States and
          in other countries where they operate.
        </p>
      </LegalSection>

      <LegalSection title="11. Security">
        <p>
          We use reputable providers and limit what we collect. No website can
          guarantee perfect security, which is one more reason we keep only the
          little information described here.
        </p>
      </LegalSection>

      <LegalSection title="12. Changes to this policy">
        <p>
          When we change how the site works, we update this policy and the date
          at the top.
        </p>
      </LegalSection>

      <LegalSection title="13. Contact">
        <p>
          Questions about this policy: <ContactEmailLink />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
