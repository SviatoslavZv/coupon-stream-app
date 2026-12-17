"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ADMIN_ROUTES } from "@/lib/constants/admin";
import { buttonClass } from "@/components/ui/button-styles";

/**
 * A failure inside an admin page (the database or a network API did not answer):
 * stay inside the admin frame, offer a retry and a way back.
 * Only the admin sees this page, so the error text is shown: it saves a trip to the logs.
 */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin page error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-display text-2xl font-black text-ink">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm text-ink/70">
        Try again. If it keeps failing, the details below help find the cause.
      </p>

      {/* Server errors reach the browser without their text, only with this ID */}
      <div className="mt-6 rounded-xl border border-line bg-white p-4 text-left text-xs text-ink/70">
        <p className="break-words font-mono">{error.message}</p>
        {error.digest && (
          <p className="mt-2">
            Error ID:{" "}
            <span className="select-all font-mono">{error.digest}</span> (search
            it in Vercel → Logs)
          </p>
        )}
      </div>

      <div className="mt-6 flex justify-center gap-3">
        <button type="button" onClick={reset} className={buttonClass("dark")}>
          Try Again
        </button>
        <Link href={ADMIN_ROUTES.dashboard} className={buttonClass("outline")}>
          Dashboard
        </Link>
      </div>
    </div>
  );
}
