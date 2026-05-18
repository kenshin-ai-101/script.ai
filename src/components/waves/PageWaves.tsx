"use client";

import { useEffect, useState } from "react";
import {
  LAPER_WAVES_DEFAULTS,
  WavesBackground,
} from "@/components/waves/WavesBackground";

/** Fixed full-viewport waves layer (hidden on mobile, matches laper.ai). */
export function PageWaves() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    setEnabled(!reduced && !mobile);

    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = () =>
      setEnabled(!window.matchMedia("(prefers-reduced-motion: reduce)").matches && !mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0">
      <WavesBackground {...LAPER_WAVES_DEFAULTS} />
    </div>
  );
}
