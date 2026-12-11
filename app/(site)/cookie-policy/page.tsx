import {
  LegalPage,
  LegalSection,
  ContactEmailLink,
} from "@/components/legal/LegalPage";

export default function CookiePolicyPage() {
  return (
    <LegalPage title="Cookie Policy">
      <LegalSection title="1. What Are Cookies">
        <p>
          Cookies are small text files stored on your device when you visit a
          website. They help sites function properly and can be used to collect
          anonymized usage data.
        </p>
      </LegalSection>

      <LegalSection title="2. How We Use Cookies">
        <p>
          We use a minimal set of cookies necessary for basic site functionality
          (for example, keeping an administrator signed in to our management
          dashboard). We may also use analytics cookies to understand how
          visitors use our site, in an anonymized and aggregated form.
        </p>
      </LegalSection>

      <LegalSection title="3. Third-Party Cookies">
        <p>
          When you click through to a retailer&apos;s website, that site may set
          its own cookies in accordance with its own cookie and privacy
          policies. We do not control these third-party cookies.
        </p>
      </LegalSection>

      <LegalSection title="4. Managing Cookies">
        <p>
          Most browsers allow you to control cookies through their settings,
          including blocking or deleting them. Please note that disabling
          cookies may affect certain site functionality.
        </p>
      </LegalSection>

      <LegalSection title="5. Contact">
        <p>
          If you have questions about our Cookie Policy, you can reach us at{" "}
          <ContactEmailLink />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
