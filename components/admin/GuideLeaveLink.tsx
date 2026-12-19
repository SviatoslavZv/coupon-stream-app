"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useGuideEditor } from "@/components/admin/GuideEditorContext";

/**
 * A link that leaves the guide editor. Moving inside the site is not a page unload,
 * so the browser would not warn: this link asks itself when comments are not saved.
 */
export default function GuideLeaveLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const { unsavedComments } = useGuideEditor();

  return (
    <Link
      href={href}
      onClick={(e) => {
        if (
          unsavedComments > 0 &&
          !confirm(
            "Some item comments are not saved and will be lost. Leave anyway?",
          )
        ) {
          e.preventDefault();
        }
      }}
      className={className}
    >
      {children}
    </Link>
  );
}
