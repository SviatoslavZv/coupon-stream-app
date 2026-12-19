"use client";

import { useCallback, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ADMIN_NOTICES,
  NOTICE_PARAM,
  NOTICE_VISIBLE_MS,
  isAdminNotice,
  type NoticeTone,
} from "@/lib/constants/admin";

const TONE_CLASS: Record<NoticeTone, string> = {
  success: "bg-green-600 text-white",
  warning: "bg-amber-100 text-amber-900 ring-1 ring-amber-300",
  error: "bg-coupon-dark text-white",
};

/**
 * Shows "Saved ✓" when the address has ?notice=saved, then removes the parameter.
 * window.history.replaceState updates the address without asking the server again,
 * and Next.js passes the change to useSearchParams, so the toast simply disappears.
 * Error notices are sticky: they wait for the × button instead of a timer.
 */
export default function AdminNoticeToast() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const notice = searchParams.get(NOTICE_PARAM);
  const current = isAdminNotice(notice) ? ADMIN_NOTICES[notice] : null;

  const close = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(NOTICE_PARAM);
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      query ? `${pathname}?${query}` : pathname,
    );
  }, [pathname, searchParams]);

  useEffect(() => {
    if (!current || current.sticky) return;

    const timer = window.setTimeout(close, NOTICE_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [current, close]);

  if (!current) return null;

  return (
    <div
      role={current.sticky ? "alert" : "status"}
      // Top of the screen, where the eye is after a save; as wide as a form
      className={`fixed top-4 left-1/2 z-50 flex w-[min(40rem,calc(100%-2rem))] -translate-x-1/2 items-center justify-center gap-3 rounded-2xl px-5 py-3 text-center text-sm font-semibold shadow-lg ${TONE_CLASS[current.tone]}`}
    >
      {current.text}
      {current.sticky && (
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="cursor-pointer text-base leading-none opacity-70 hover:opacity-100"
        >
          ×
        </button>
      )}
    </div>
  );
}
