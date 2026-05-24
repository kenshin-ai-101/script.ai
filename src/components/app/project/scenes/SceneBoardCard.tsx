"use client";

import {
  ArrowRight,
  MessageCircle,
  Pencil,
  PlayCircle,
  Sparkles,
  Users,
} from "lucide-react";

import { SceneBoardCardHeader } from "@/components/app/project/scenes/SceneBoardCardHeader";
import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";
import { LOCATION_TYPE } from "@/lib/laper-loro";
import { sceneBoardBaseName } from "@/lib/scene-board-labels";

type SceneBoardCardProps = {
  item: SceneBoardItem;
  selected: boolean;
  noDescriptionLabel: string;
  generateScriptLabel: string;
  editLabel: string;
  videoGenLabel: string;
  peopleUnit: string;
  dialogueUnit: string;
  onSelect: () => void;
  onEdit: () => void;
};

const btnClass =
  "inline-flex h-7 items-center justify-center gap-1.5 overflow-hidden rounded-full border border-[#e4e8e6] bg-[#fcfdfc] px-2.5 text-[12px] font-medium text-[#171a19] shadow-[0_2px_4px_rgba(0,0,0,0.05),0_1px_2px_-1px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f6f8f7]";

const statPillClass =
  "inline-flex h-5 items-center gap-1 rounded-full border border-[#e4e8e6] bg-[#fcfdfc] px-2 text-[12px] leading-none text-[#171a19] shadow-[0_1px_2px_rgba(0,0,0,0.04)]";

function locationTypeLabel(type: string | undefined) {
  if (type === LOCATION_TYPE.EXT) return "EXT";
  if (type === LOCATION_TYPE.INT_EXT) return "INT/EXT";
  return "INT";
}

/** Production scene board card — slim green header + selectable white body. */
export function SceneBoardCard({
  item,
  selected,
  noDescriptionLabel,
  generateScriptLabel,
  editLabel,
  videoGenLabel,
  peopleUnit,
  dialogueUnit,
  onSelect,
  onEdit,
}: SceneBoardCardProps) {
  const {
    metaLine,
    timeShortLabel,
    characterCount,
    dialogueCount,
    pageEighthsLabel,
    scene,
  } = item;
  const description = scene.description?.trim() || noDescriptionLabel;
  const coverCaption = sceneBoardBaseName(
    scene.name?.trim() || `Scene ${item.index + 1}`,
    item.index,
  );

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={[
        "flex w-full flex-col overflow-hidden rounded-[32px] p-2 text-left",
        "border border-[#e4e8e6]/70 bg-[#fcfdfc]",
        "shadow-[0_2px_4px_rgba(0,0,0,0.05),0_1px_2px_-1px_rgba(0,0,0,0.05)]",
        selected ? "ring-2 ring-[#1f5a42]/25" : "",
      ].join(" ")}
    >
      <SceneBoardCardHeader
        caption={coverCaption}
        timeShortLabel={timeShortLabel}
        sceneNumber={item.index + 1}
        locationTypeLabel={locationTypeLabel(scene.locationType)}
        imageUrl={scene.stillImage}
      />

      <div
        className={[
        "flex min-h-[170px] flex-col gap-2 bg-[#fcfdfc] px-1 py-2",
      ].join(" ")}
    >
        <p className="truncate px-1 text-[13px] font-semibold leading-5 tracking-[0.01em] text-[#171a19]">
          {metaLine}
        </p>

        <div className="flex items-center gap-1.5 px-1">
          <span className={statPillClass}>
            <Users className="h-3 w-3" strokeWidth={1.6} />
            {characterCount}
            {peopleUnit}
          </span>
          <span className={statPillClass}>
            <MessageCircle className="h-3 w-3" strokeWidth={1.6} />
            {dialogueCount}
            {dialogueUnit}
          </span>
          <span className={statPillClass}>
            <ArrowRight className="h-3 w-3" strokeWidth={1.6} />
            {pageEighthsLabel}
          </span>
        </div>

        <p className="line-clamp-1 min-h-5 px-1 text-[13px] leading-5 text-[#6b7370]">
          {description}
        </p>

        <div className="mt-auto flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={(e) => e.stopPropagation()}
              className={btnClass}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#23382f]" strokeWidth={1.7} />
              {generateScriptLabel}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className={btnClass}
            >
              <Pencil className="h-3.5 w-3.5 text-[#23382f]" strokeWidth={1.7} />
              {editLabel}
            </button>
          </div>
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            className={`${btnClass} w-full`}
          >
            <PlayCircle className="h-3.5 w-3.5 text-[#23382f]" strokeWidth={1.7} />
            {videoGenLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
