"use client";

import { useMemo } from "react";

import { resolveShotFrameSrc } from "@/lib/storyboard-frame-preview";
import type { LoroShot } from "@/lib/laper-loro";

type ShotFramePreviewProps = {
  shot: LoroShot;
  shotLabel: string;
  className?: string;
};

/** Production-aligned 16:9 shot frame for storyboard table rows. */
export function ShotFramePreview({
  shot,
  shotLabel,
  className = "",
}: ShotFramePreviewProps) {
  const src = useMemo(
    () => resolveShotFrameSrc(shot, shotLabel),
    [shot, shotLabel],
  );

  return (
    <div
      className={[
        "relative aspect-video w-[112px] shrink-0 overflow-hidden rounded-lg border border-[#e4e8e6] bg-[#edf0ee] shadow-sm",
        className,
      ].join(" ")}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-mono text-xs font-semibold tabular-nums text-[#6f7773]">
          {shotLabel}
        </div>
      )}
    </div>
  );
}
