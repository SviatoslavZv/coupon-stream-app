"use client";

import { useCallback, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ADMIN_NOTICES,
  NOTICE_PARAM,
  NOTICE_VISIBLE_MS,
  isAdminNotice,
} from "@/lib/constants/admin";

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
      className={`fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg ${
        current.sticky ? "bg-coupon-dark" : "bg-ink"
      }`}
    >
      {current.text}
      {current.sticky && (
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="cursor-pointer text-base leading-none text-white/80 hover:text-white"
        >
          ×
        </button>
      )}
    </div>
  );
}
