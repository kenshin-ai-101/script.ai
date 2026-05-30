"use client";

import type { ReactNode } from "react";
import { Film, MessageCircle, Pencil, Sparkles, User } from "lucide-react";

import type { CharacterAppearance } from "@/lib/character-stats";
import type { LoroCharacter } from "@/lib/laper-loro";
import {
  buildCharacterMeta,
  characterCardGradient,
  isCharacterProfileIncomplete,
  normalizeCharacterColor,
} from "@/lib/character-entity";

type CharacterCardProps = {
  character: LoroCharacter;
  selected: boolean;
  appearance?: CharacterAppearance;
  labels: {
    unnamed: string;
    portrait: string;
    incomplete: string;
    bioPending: string;
    gender: Record<string, string>;
    ageYears: string;
    scenes: string;
    lines: string;
    generate: string;
    edit: string;
  };
  onSelect: () => void;
  onEdit: () => void;
  onGenerate: () => void;
  generating?: boolean;
};

function StatBadge({
  icon: Icon,
  children,
}: {
  icon: typeof Film;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-border/80 bg-background px-1.5 text-xs text-foreground shadow-sm">
      <Icon className="h-3 w-3 shrink-0" aria-hidden />
      {children}
    </span>
  );
}

export function CharacterCard({
  character,
  selected,
  appearance,
  labels,
  onSelect,
  onEdit,
  onGenerate,
  generating = false,
}: CharacterCardProps) {
  const displayName = character.name?.trim() || labels.unnamed;
  const color = normalizeCharacterColor(character.color);
  const meta = buildCharacterMeta(character, {
    gender: labels.gender,
    ageYears: labels.ageYears,
  });
  const bio = character.bio?.trim();
  const bioText = bio
    ? bio
    : isCharacterProfileIncomplete(character)
      ? labels.incomplete
      : labels.bioPending;

  return (
    <article
      className={[
        "group flex w-full max-w-[256px] flex-col overflow-hidden rounded-3xl border bg-background shadow-sm transition-all",
        selected
          ? "border-primary/40 ring-2 ring-primary/15"
          : "border-border/60 hover:border-foreground/20 hover:shadow-md",
      ].join(" ")}
      onClick={onSelect}
    >
      <div className="p-2">
        <div
          className="relative aspect-square w-full overflow-hidden rounded-2xl"
          style={{ background: characterCardGradient(color) }}
          aria-label={labels.portrait}
        >
          {character.avatar?.trim() ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={character.avatar}
              alt={displayName}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-white/35">
              <User className="h-16 w-16 stroke-[1.25]" aria-hidden />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3">
            <p className="truncate text-base font-semibold leading-tight text-white">
              {displayName}
            </p>
            {meta ? (
              <p className="mt-0.5 truncate text-sm text-white/80">{meta}</p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 px-3 pb-2">
        <StatBadge icon={Film}>
          {labels.scenes.replace("{{count}}", String(appearance?.sceneCount ?? 0))}
        </StatBadge>
        <StatBadge icon={MessageCircle}>
          {labels.lines.replace("{{count}}", String(appearance?.dialogueCount ?? 0))}
        </StatBadge>
      </div>

      <p className="line-clamp-4 flex-1 px-3 pb-2 text-sm leading-relaxed text-muted-foreground">
        {bioText}
      </p>

      <div className="flex gap-2 px-3 pb-3">
        <button
          type="button"
          disabled={generating}
          onClick={(event) => {
            event.stopPropagation();
            onGenerate();
          }}
          className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-border bg-background px-2.5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent disabled:cursor-wait disabled:opacity-60"
        >
          <Sparkles
            className={["h-3.5 w-3.5", generating ? "animate-spin" : ""].join(" ")}
            aria-hidden
          />
          {labels.generate}
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onEdit();
          }}
          className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-border bg-background px-2.5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          {labels.edit}
        </button>
      </div>
    </article>
  );
}
