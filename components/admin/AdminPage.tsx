import type { ReactNode } from "react";

// Page widths of the admin: one name per kind of page instead of a max-w-* on every page.
const WIDTH_CLASS = {
  /** One form: add or edit a coupon, store or link. */
  form: "max-w-xl",
  /** A form with a list under it: a guide and its items. */
  editor: "max-w-2xl",
  /** A table of rows: stores, links, guides. */
  list: "max-w-4xl",
  /** A wide table or the dashboard. */
  wide: "max-w-5xl",
  /** The Amazon import with its many columns. */
  full: "max-w-6xl",
} as const;

export type AdminPageWidth = keyof typeof WIDTH_CLASS;

/** The centred frame of an admin page. */
export default function AdminPage({
  width,
  children,
}: {
  width: AdminPageWidth;
  children: ReactNode;
}) {
  return (
    <div className={`mx-auto px-4 py-10 ${WIDTH_CLASS[width]}`}>{children}</div>
  );
}
