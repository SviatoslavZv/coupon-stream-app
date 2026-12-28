// components/legal/LegalPage.tsx

// The frame shared by the legal pages (privacy, terms, cookies, disclaimer):
// the same width, heading, "Last updated" line, section headings and contact link.

import type { ReactNode } from "react";
import {
  CONTACT_EMAIL,
  LEGAL_PAGES_UPDATED,
  type LegalPath,
} from "@/lib/constants/site";
import { formatMonthYear } from "@/lib/utils";
import PageTitle from "@/components/ui/PageTitle";
import SitePage from "@/components/layout/SitePage";

/** "2026-12-28" → "December 28, 2026"; "2026-07" → "July 2026". In UTC, so the day never shifts. */
function formatUpdated(value: string): string {
  if (value.length <= 7) return formatMonthYear(value);
  return new Date(value).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

interface LegalPageProps {
  title: string;
  /** The page's own address: its "Last updated" date comes from LEGAL_PAGES_UPDATED */
  path: LegalPath;
  /** An optional highlighted box between the date and the first section. */
  notice?: ReactNode;
  children: ReactNode;
}

export function LegalPage({ title, path, notice, children }: LegalPageProps) {
  return (
    <SitePage width="text">
      <PageTitle>{title}</PageTitle>
      <p className="mt-2 text-sm text-ink/70">
        Last updated: {formatUpdated(LEGAL_PAGES_UPDATED[path])}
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

/** A titled part inside a section, e.g. "Information you send us". */
export function LegalSubsection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-3">
      <h3 className="mb-1 font-semibold text-ink">{title}</h3>
      {children}
    </div>
  );
}

/** A bulleted list inside a section. */
export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5">{children}</ul>;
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
