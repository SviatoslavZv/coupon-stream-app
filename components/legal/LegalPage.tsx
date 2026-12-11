// components/legal/LegalPage.tsx

// The frame shared by the legal pages (privacy, terms, cookies, disclaimer):
// the same width, heading, "Last updated" line, section headings and contact link.

import type { ReactNode } from "react";
import { CONTACT_EMAIL, LEGAL_PAGES_UPDATED } from "@/lib/constants/site";
import { formatMonthYear } from "@/lib/utils";
import PageTitle from "@/components/ui/PageTitle";
import SitePage from "@/components/layout/SitePage";

interface LegalPageProps {
  title: string;
  /** An optional highlighted box between the date and the first section. */
  notice?: ReactNode;
  children: ReactNode;
}

export function LegalPage({ title, notice, children }: LegalPageProps) {
  return (
    <SitePage width="text">
      <PageTitle>{title}</PageTitle>
      <p className="mt-2 text-sm text-ink/70">
        Last updated: {formatMonthYear(LEGAL_PAGES_UPDATED)}
      </p>

      {notice && (
        <div className="mt-6 rounded-2xl border border-coupon bg-coupon/5 p-4 text-sm font-medium text-ink">
          {notice}
        </div>
      )}

      <div className="mt-8 flex flex-col gap-6 text-sm leading-relaxed text-ink/80">
        {children}
      </div>
    </SitePage>
  );
}

interface LegalSectionProps {
  /** The heading with its number, e.g. "2. How We Use Cookies". */
  title: string;
  children: ReactNode;
}

export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section>
      <h2 className="mb-2 font-display text-lg font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

/** Links inside the legal text: another page of the site or an outside policy. */
export const LEGAL_LINK_CLASS = "text-coupon-dark underline hover:no-underline";

/** Our contact address as a mail link, styled like the other legal links. */
export function ContactEmailLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className={LEGAL_LINK_CLASS}>
      {CONTACT_EMAIL}
    </a>
  );
}
