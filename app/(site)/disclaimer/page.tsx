import {
  LegalPage,
  LegalSection,
  ContactEmailLink,
} from "@/components/legal/LegalPage";

export default function DisclaimerPage() {
  return (
    <LegalPage
      path="/disclaimer"
      title="Disclaimer"
      notice={
        <>
          By accessing or using CouponCreek, you fully and unconditionally
          accept all terms set out in this Disclaimer. If you do not agree,
          please discontinue use of the site immediately.
        </>
      }
    >
      <LegalSection title="1. General Disclaimer">
        <p>
          CouponCreek is provided on an &quot;as is&quot; and &quot;as
          available&quot; basis, without warranties of any kind, express or
          implied. We make no representations or warranties of any kind, express
          or implied, regarding the operation of the site or the information,
          content, or materials included on it.
        </p>
      </LegalSection>

      <LegalSection title="2. Accuracy of Offers">
        <p>
          Promo codes, discounts, and offers listed on CouponCreek are set and
          controlled entirely by third-party retailers. Retailers may change,
          restrict, or discontinue any offer at any time and without notice to
          us. While we make reasonable efforts to keep listings current, we do
          not guarantee that any specific code, discount, or offer will be
          valid, available, or work as described at the time you attempt to use
          it.
        </p>
      </LegalSection>

      <LegalSection title="3. Affiliate Disclosure">
        <p>
          Some links on CouponCreek are affiliate links. If you click one of
          these links and make a purchase, we may earn a commission from the
          retailer. This comes at no additional cost to you and does not affect
          the price you pay. Our affiliate relationships do not influence which
          stores, brands, or offers we choose to list.
        </p>
      </LegalSection>

      <LegalSection title="4. No Endorsement">
        <p>
          The inclusion of any store, brand, or product on CouponCreek does not
          constitute an endorsement or guarantee of that store, brand, or
          product. We are not responsible for the quality, safety, legality, or
          any other aspect of goods or services offered by third-party
          retailers.
        </p>
      </LegalSection>

      <LegalSection title="5. Third-Party Websites">
        <p>
          CouponCreek contains links to websites operated by third parties. We
          have no control over, and assume no responsibility for, the content,
          privacy policies, security practices, or actions of any third-party
          website. Visiting a linked website is done entirely at your own risk.
        </p>
      </LegalSection>

      <LegalSection title="6. Price and Availability Changes">
        <p>
          Prices, discounts, and product availability shown or implied on
          CouponCreek are subject to change at any time by the relevant
          retailer, without notice to us or to you. We are not responsible for
          any discrepancy between the offer as listed and the offer as presented
          on the retailer&apos;s website.
        </p>
      </LegalSection>

      <LegalSection title="7. Limitation of Liability">
        <p>
          To the fullest extent permitted by law, CouponCreek and its operator
          shall not be liable for any direct, indirect, incidental,
          consequential, or punitive damages arising out of or related to your
          use of the site, your reliance on any information provided, or your
          interactions with any third-party retailer, including but not limited
          to lost savings, failed transactions, or dissatisfaction with a
          purchased product or service.
        </p>
      </LegalSection>

      <LegalSection title="8. Changes to This Disclaimer">
        <p>
          We may update this Disclaimer from time to time. Continued use of the
          site after changes are posted constitutes your acceptance of the
          updated Disclaimer.
        </p>
      </LegalSection>

      <LegalSection title="9. Contact">
        <p>
          If you have questions about this Disclaimer, you can reach us at{" "}
          <ContactEmailLink />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
