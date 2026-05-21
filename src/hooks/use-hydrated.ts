"use client";

import { useEffect, useState } from "react";

/** True after the first client paint — use to avoid SSR/client markup drift for browser-only state. */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return hydrated;
}
