import type { ReactNode } from "react";

// Every admin table gets the same look from here: the scrolling frame, a sticky header,
// cell padding and row lines. Pages write plain <table>, <th> and <td>, adding classes
// only for what is special about a column (colour, font, width).
const FRAME_CLASS =
  "max-h-[60vh] overflow-y-auto rounded-2xl border border-line bg-white [&_table]:w-full [&_table]:text-left [&_table]:text-sm [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-paper [&_thead]:shadow-[0_1px_0_var(--color-line)] [&_th]:py-3 [&_th]:font-medium [&_th]:text-ink/60 [&_td]:py-3 [&_tbody>tr]:border-b [&_tbody>tr]:border-line [&_tbody>tr:last-child]:border-0";

// Normal tables breathe; dense ones (many columns) keep cells tight and aligned to the top.
const SPACING_CLASS = {
  normal: "[&_th]:px-5 [&_td]:px-5",
  dense: "[&_th]:px-3 [&_td]:px-3 [&_td]:align-top",
} as const;

export default function AdminTableFrame({
  children,
  dense = false,
  className = "",
}: {
  children: ReactNode;
  dense?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`${FRAME_CLASS} ${SPACING_CLASS[dense ? "dense" : "normal"]} ${className}`}
    >
      {children}
    </div>
  );
}
