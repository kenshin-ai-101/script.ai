"use client";

import { MODULE_DEMO_ASSETS } from "@/lib/constants";

/** Paper texture overlay — matches production bt() component. */
export function ScriptPaperTexture() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 opacity-[0.35] mix-blend-multiply"
      style={{
        backgroundImage: `url(${MODULE_DEMO_ASSETS.paperBackground})`,
        backgroundRepeat: "repeat",
        filter: "contrast(1.2)",
      }}
    />
  );
}
