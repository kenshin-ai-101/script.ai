"use client";

import { useEffect, useState } from "react";
import {
  LAPER_WAVES_DEFAULTS,
  WavesBackground,
} from "@/components/waves/WavesBackground";

/** Port of laper.ai `h9` — fixed waves layer, hidden when viewport &lt; 768px */
export function PageWaves() {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const update = () => setMobile(window.innerWidth < 768);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  if (mobile) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0">
      <WavesBackground {...LAPER_WAVES_DEFAULTS} />
    </div>
  );
}
