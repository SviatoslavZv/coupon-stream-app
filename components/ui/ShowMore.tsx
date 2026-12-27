"use client";

// components/ui/ShowMore.tsx
//
// The rest of a long list behind one button. The hidden part is rendered on
// the server and stays in the HTML: search engines read every coupon, the
// visitor first sees only the best ones. Opening is one way: the button goes
// away, as on the coupon sites shoppers already know.

import { useId, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button-styles";

export default function ShowMore({
  count,
  label,
  children,
}: {
  /** How many items are hidden, for the button text */
  count: number;
  /** What the items are, in the plural: "offers" */
  label: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const regionId = useId();

  return (
    <>
      {/* display: contents keeps the cards in the parent list and its gaps */}
      <div
        id={regionId}
        hidden={!open}
        className={open ? "contents" : undefined}
      >
        {children}
      </div>
      {!open && (
        <button
          type="button"
          aria-expanded={false}
          aria-controls={regionId}
          onClick={() => setOpen(true)}
          className={buttonClass("outline", "md", "self-center")}
        >
          Show {count} more {label}
        </button>
      )}
    </>
  );
}
