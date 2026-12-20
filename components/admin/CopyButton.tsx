"use client";

import { useEffect, useState } from "react";
import { actionClass } from "@/components/ui/button-styles";

/** How long "Copied ✓" stays on the button */
const COPIED_MS = 2000;

/** Copies the text to the clipboard and says so on the button for a moment. */
export default function CopyButton({
  text,
  label,
}: {
  text: string;
  label: string;
}) {
  const [isCopied, setIsCopied] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = window.setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [isCopied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setHasFailed(false);
      setIsCopied(true);
    } catch {
      // No clipboard (an old browser or a page without https): show the text to copy by hand
      setHasFailed(true);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={copy}
        title={text}
        className={actionClass("neutral")}
      >
        {isCopied ? "Copied ✓" : label}
      </button>
      {hasFailed && (
        <input
          readOnly
          value={text}
          onFocus={(e) => e.currentTarget.select()}
          aria-label={label}
          className="w-64 rounded border border-line px-2 py-1 text-xs"
        />
      )}
    </span>
  );
}
