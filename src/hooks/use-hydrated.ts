"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** True after the first client paint — use to avoid SSR/client markup drift for browser-only state. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
