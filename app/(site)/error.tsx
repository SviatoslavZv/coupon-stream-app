"use client";

import { useEffect } from "react";
import Link from "next/link";
import MessagePage from "@/components/layout/MessagePage";
import { buttonClass } from "@/components/ui/button-styles";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <MessagePage
      badge="Oops"
      title="Something went wrong on our end"
      text="We're working on it. Please try again in a moment, or head back to the homepage."
      actions={
        <>
          <button
            type="button"
            onClick={reset}
            className={buttonClass("primary")}
          >
            Try Again
          </button>
          <Link href="/" className={buttonClass("outline")}>
            Back to Homepage
          </Link>
        </>
      }
    >
      {/* Server errors get a short ID: search it in Vercel → Logs to find the cause */}
      {error.digest && (
        <p className="mt-8 text-xs text-ink/50">
          Error ID: <span className="select-all font-mono">{error.digest}</span>
        </p>
      )}
    </MessagePage>
  );
}
