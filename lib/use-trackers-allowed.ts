"use client";

// The browser's verdict on trackers (lib/analytics-region.ts), for components:
// null on the server and before hydration, so the static page is the same for
// everyone; then true outside Europe, false inside.

import { useSyncExternalStore } from "react";
import { mayLoadTrackers } from "@/lib/analytics-region";

// The time zone never changes while the page is open
const subscribeNever = () => () => {};
const clientSnapshot = () =>
  mayLoadTrackers(Intl.DateTimeFormat().resolvedOptions().timeZone);
const serverSnapshot = () => null;

export function useTrackersAllowed(): boolean | null {
  return useSyncExternalStore(subscribeNever, clientSnapshot, serverSnapshot);
}
