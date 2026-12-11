import type { ReactNode } from "react";

/** The main heading (h1) of a public page: stores, categories, brands, legal pages. */
export default function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="font-display text-2xl font-black text-ink sm:text-3xl">
      {children}
    </h1>
  );
}

/** The short line under a page title that says what the page is for. */
export function PageLead({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1 text-sm text-ink/70 sm:mt-2 sm:text-base">{children}</p>
  );
}
