"use client";

import type { MouseEvent } from "react";
import { ImageIcon, MapPin, Pencil, Sparkles, User } from "lucide-react";

import type { LoroLocation } from "@/lib/laper-loro";

type LocationCardProps = {
  location: LoroLocation;
  selected: boolean;
  sceneCount: number;
  characterCount?: number;
  unnamedLabel: string;
  emptyDescriptionLabel: string;
  scoutingAddInfoLabel: string;
  scoutingGeneratingLabel: string;
  generateLabel: string;
  editLabel: string;
  sceneUnitLabel: string;
  characterUnitLabel: string;
  isGenerating?: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onGenerate: () => void;
};

/** Production `LocationCard` — 15rem card with 16:9 scouting preview. */
export function LocationCard({
  location,
  selected,
  sceneCount,
  characterCount = 0,
  unnamedLabel,
  emptyDescriptionLabel,
  scoutingAddInfoLabel,
  scoutingGeneratingLabel,
  generateLabel,
  editLabel,
  sceneUnitLabel,
  characterUnitLabel,
  onSelect,
  onEdit,
  onGenerate,
  isGenerating = false,
}: LocationCardProps) {
  const displayName = location.name?.trim() || unnamedLabel;
  const description = location.description?.trim();
  const hasDescription = Boolean(description);
  const scoutingImage = location.scoutingImage?.trim();

  const handleGenerate = (event: MouseEvent) => {
    event.stopPropagation();
    if (!hasDescription) {
      onEdit();
      return;
    }
    onGenerate();
  };

  return (
    <article
      className={[
        "flex w-[15rem] flex-col overflow-hidden rounded-3xl border bg-background shadow-sm transition-all",
        selected
          ? "border-primary/40 ring-2 ring-primary/15"
          : "border-border/80 hover:border-foreground/20 hover:shadow-md",
      ].join(" ")}
      onClick={onSelect}
    >
      <div className="w-full p-2">
        <div
          className="relative w-full overflow-hidden rounded-xl"
          style={{ aspectRatio: "16 / 9" }}
        >
          {scoutingImage && !isGenerating ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={scoutingImage}
              alt={displayName}
              className="h-full w-full object-cover"
            />
          ) : null}
          {isGenerating ? (
            <div className="absolute inset-0 z-10 bg-primary/85" />
          ) : null}
          {!scoutingImage && !isGenerating && !hasDescription ? (
            <div className="flex h-full w-full items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground bg-muted">
              <p className="px-4 text-center text-xs leading-relaxed text-muted-foreground">
                {scoutingAddInfoLabel}
              </p>
            </div>
          ) : null}
          {!scoutingImage && !isGenerating && hasDescription ? (
            <div className="flex h-full w-full items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground bg-muted">
              <ImageIcon className="h-12 w-12 text-muted-foreground opacity-40" />
            </div>
          ) : null}
        </div>
      </div>

      <div className="px-3 pb-1">
        <div className="truncate text-base font-semibold leading-tight text-foreground">
          {isGenerating ? scoutingGeneratingLabel : displayName}
        </div>
      </div>

      <div className="px-3 pb-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" strokeWidth={2} />
            {sceneCount} {sceneUnitLabel}
          </span>
          <span className="inline-flex items-center gap-1">
            <User className="h-3 w-3" strokeWidth={2} />
            {characterCount} {characterUnitLabel}
          </span>
        </div>
      </div>

      <div className="px-3 pb-1.5">
        <p className="line-clamp-3 text-base leading-relaxed text-muted-foreground">
          {description || emptyDescriptionLabel}
        </p>
      </div>

      <div className="flex gap-2 px-3 pb-2">
        <button
          type="button"
          onClick={handleGenerate}
          onMouseDown={(event) => event.stopPropagation()}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {generateLabel}
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onEdit();
          }}
          onMouseDown={(event) => event.stopPropagation()}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Pencil className="h-3.5 w-3.5" />
          {editLabel}
        </button>
      </div>
    </article>
  );
}
