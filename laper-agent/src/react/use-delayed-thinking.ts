"use client";

import { useEffect, useRef, useState } from "react";

/** Production parity: keep thinking visible for at least `delayMs` after stream starts. */
export function useDelayedThinking(active: boolean, delayMs = 2000): boolean {
  const [visible, setVisible] = useState(active);
  const startedAtRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const clearTimer = () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };

    if (active) {
      clearTimer();
      if (!visible) {
        startedAtRef.current = performance.now();
        setVisible(true);
      }
      return clearTimer;
    }

    if (!visible) return clearTimer;

    const elapsed = performance.now() - startedAtRef.current;
    if (elapsed >= delayMs) {
      setVisible(false);
      return clearTimer;
    }

    clearTimer();
    timeoutRef.current = window.setTimeout(() => {
      setVisible(false);
      timeoutRef.current = null;
    }, delayMs - elapsed);

    return clearTimer;
  }, [active, delayMs, visible]);

  return visible;
}
