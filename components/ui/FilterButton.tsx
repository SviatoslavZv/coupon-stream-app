"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { chipClass } from "@/components/ui/button-styles";

/**
 * A filter chip on category and brand pages. A button, not a link: crawlers follow
 * every <a href>, and links to all filter combinations turned into thousands of
 * near-empty pages for them. People click and get the same filtered page as before.
 */
export default function FilterButton({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={isPending}
      onClick={() =>
        startTransition(() => router.push(href, { scroll: false }))
      }
      className={chipClass(active)}
    >
      {children}
    </button>
  );
}
