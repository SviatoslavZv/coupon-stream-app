import {
  LegalPage,
  LegalSection,
  ContactEmailLink,
} from "@/components/legal/LegalPage";

export default function TermsOfUsePage() {
  return (
    <LegalPage path="/terms-of-use" title="Terms of Use">
      <LegalSection title="1. Acceptance of Terms">
        <p>
          By accessing or using CouponCreek, you agree to be bound by these
          Terms of Use. If you do not agree, please do not use our site.
        </p>
      </LegalSection>

      <LegalSection title="2. Nature of Our Service">
        <p>
          CouponCreek is a free service that aggregates publicly available promo
          codes, coupons, and deals from third-party retailers. We do not sell
          products or process payments — all purchases are made directly with
          the retailer.
        </p>
      </LegalSection>

      <LegalSection title="3. No Guarantee of Accuracy">
        <p>
          While we make reasonable efforts to keep listed offers accurate and up
          to date, promo codes and deals are set by third-party retailers and
          may change or expire without notice. We do not guarantee that any
          specific code or offer will work at the time you use it.
        </p>
      </LegalSection>

      <LegalSection title="4. Affiliate Relationships">
        <p>
          CouponCreek may receive a commission when you click through to a
          retailer and make a purchase, through affiliate partnerships. This
          does not influence which offers we list or affect the price you pay.
        </p>
      </LegalSection>

      <LegalSection title="5. Limitation of Liability">
        <p>
          CouponCreek is provided &quot;as is&quot; without warranties of any
          kind. We are not responsible for any loss or damage resulting from
          your use of third-party retailer websites, products, or services.
        </p>
      </LegalSection>

      <LegalSection title="6. Changes to These Terms">
        <p>
          We may update these Terms of Use from time to time. Continued use of
          the site after changes are posted constitutes acceptance of the
          updated terms.
        </p>
      </LegalSection>

      <LegalSection title="7. Contact">
        <p>
          If you have questions about these Terms of Use, you can reach us at{" "}
          <ContactEmailLink />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
