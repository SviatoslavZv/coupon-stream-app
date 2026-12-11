import Link from "next/link";
import {
  LegalPage,
  LegalSection,
  ContactEmailLink,
  LEGAL_LINK_CLASS,
} from "@/components/legal/LegalPage";

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <LegalSection title="1. Introduction">
        <p>
          CouponCreek (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;)
          respects your privacy. This Privacy Policy explains what information
          we collect when you visit our website and how we use it.
        </p>
      </LegalSection>

      <LegalSection title="2. Information We Collect">
        <p>
          We do not require account registration to browse or use CouponCreek.
          We do not collect personal information such as your name, email
          address, or payment details through normal use of the site. We may use
          standard analytics tools (such as Vercel Analytics) that collect
          anonymized, aggregated usage data — for example, which pages are
          visited and general traffic patterns — to help us improve the site.
        </p>
      </LegalSection>

      <LegalSection title="3. Affiliate Links">
        <p>
          CouponCreek participates in affiliate marketing programs. When you
          click certain links or buttons on our site to visit a retailer, we may
          earn a commission if you make a purchase, at no additional cost to
          you. This does not affect the price you pay.
        </p>
      </LegalSection>

      <LegalSection title="4. Cookies">
        <p>
          Our site may use cookies for basic functionality and analytics. See
          our{" "}
          <Link href="/cookie-policy" className={LEGAL_LINK_CLASS}>
            Cookie Policy
          </Link>{" "}
          for more details.
        </p>
      </LegalSection>

      <LegalSection title="5. Third-Party Sites">
        <p>
          Our site contains links to third-party retailer websites. We are not
          responsible for the privacy practices or content of those external
          sites. We encourage you to review their privacy policies before
          providing any personal information.
        </p>
      </LegalSection>

      <LegalSection title="6. Contact">
        <p>
          If you have questions about this Privacy Policy, you can reach us at{" "}
          <ContactEmailLink />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
