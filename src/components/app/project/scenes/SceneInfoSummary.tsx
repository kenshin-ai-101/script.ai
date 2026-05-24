"use client";

import { MapPin, Package, Users } from "lucide-react";

import { SceneBoardCardHeader } from "@/components/app/project/scenes/SceneBoardCardHeader";
import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";

type SceneInfoSummaryProps = {
  item: SceneBoardItem;
  noDescriptionLabel: string;
  peopleUnit: string;
  propsUnit: string;
  placesUnit: string;
  className?: string;
};

/** Read-only production scene card body (header + meta + stats + description). */
export function SceneInfoSummary({
  item,
  noDescriptionLabel,
  peopleUnit,
  propsUnit,
  placesUnit,
  className = "",
}: SceneInfoSummaryProps) {
  const {
    headerCaption,
    metaLine,
    timeShortLabel,
    characterCount,
    propCount,
    locationCount,
    scene,
  } = item;
  const description = scene.description?.trim() || noDescriptionLabel;

  return (
    <article
      className={[
        "flex w-full max-w-[248px] flex-col overflow-hidden rounded-[10px]",
        "border border-[#e4e8e6] bg-white",
        "shadow-[0_2px_8px_-1px_rgba(0,0,0,0.08),0_4px_16px_-2px_rgba(0,0,0,0.06)]",
        className,
      ].join(" ")}
    >
      <SceneBoardCardHeader
        caption={headerCaption}
        timeShortLabel={timeShortLabel}
      />
      <div className="flex flex-col gap-2 rounded-b-[10px] bg-[#f0f7ff] px-3 pb-3 pt-2.5 ring-2 ring-[#3b82f6] ring-inset">
        <p className="truncate text-[13px] font-semibold leading-[1.35] text-[#171a19]">
          {metaLine}
        </p>
        <p className="font-mono text-[10px] text-[#8a928f]">{scene.id}</p>
        <div className="flex items-center gap-3 text-[11px] leading-none text-[#8a928f]">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" strokeWidth={1.5} />
            {characterCount}
            {peopleUnit}
          </span>
          <span className="inline-flex items-center gap-1">
            <Package className="h-3.5 w-3.5" strokeWidth={1.5} />
            {propCount}
            {propsUnit}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
            {locationCount}
            {placesUnit}
          </span>
        </div>
        <p className="text-[11px] leading-[1.45] text-[#8a928f]">{description}</p>
      </div>
    </article>
  );
}
