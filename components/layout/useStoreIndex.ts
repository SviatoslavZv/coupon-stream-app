"use client";

// The header search's store list, loaded on demand (lib/store-index.ts).
// One request per browser tab: every search box on the page shares it.

import { useCallback, useState } from "react";
import {
  readStoreIndex,
  STORE_INDEX_PATH,
  type StoreIndexEntry,
} from "@/lib/store-index";

let request: Promise<StoreIndexEntry[]> | null = null;

function fetchStoreIndex(): Promise<StoreIndexEntry[]> {
  request ??= fetch(STORE_INDEX_PATH)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<unknown>;
    })
    .then(readStoreIndex)
    .catch((error: unknown) => {
      // Let the next focus try again instead of keeping the failure
      request = null;
      throw error;
    });
  return request;
}

export type StoreIndexState =
  | { status: "idle" | "loading" | "failed" }
  | { status: "ready"; stores: StoreIndexEntry[] };

export function useStoreIndex(): {
  state: StoreIndexState;
  /** Call when a search is about to start (focus, overlay opened) */
  load: () => void;
} {
  const [state, setState] = useState<StoreIndexState>({ status: "idle" });

  const load = useCallback(() => {
    setState((current) =>
      current.status === "ready" || current.status === "loading"
        ? current
        : { status: "loading" },
    );
    fetchStoreIndex().then(
      (stores) => setState({ status: "ready", stores }),
      () => setState({ status: "failed" }),
    );
  }, []);

  return { state, load };
}
