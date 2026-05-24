"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Film, MessageCircle, User } from "lucide-react";

import { TriangleConnectionLines } from "@/components/TriangleConnectionLines";
import type { CharacterAppearance } from "@/lib/character-stats";
import {
  buildCharacterMeta,
  characterCardGradient,
  normalizeCharacterColor,
} from "@/lib/character-entity";
import {
  layoutNetworkCharacters,
  NETWORK_CARD_SCALE,
  NETWORK_CARD_WIDTH,
} from "@/lib/character-network-layout";
import type { LoroCharacter, LoroCharacterRelation } from "@/lib/laper-loro";

type CharacterNetworkViewProps = {
  characters: LoroCharacter[];
  relations: LoroCharacterRelation[];
  appearances: Record<string, CharacterAppearance>;
  selectedId: string | null;
  labels: {
    unnamed: string;
    gender: Record<string, string>;
    ageYears: string;
    scenes: string;
    lines: string;
    networkLabel: string;
    relationsCount: string;
  };
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
};

export function CharacterNetworkView({
  characters,
  relations,
  appearances,
  selectedId,
  labels,
  onSelect,
  onEdit,
}: CharacterNetworkViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const measure = () => {
      const rect = node.getBoundingClientRect();
      setSize({ width: rect.width, height: rect.height });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const layouts = useMemo(
    () => layoutNetworkCharacters(characters, size.width, size.height),
    [characters, size.height, size.width],
  );

  const layoutById = useMemo(
    () => new Map(layouts.map((layout) => [layout.id, layout])),
    [layouts],
  );

  const idToIndex = useMemo(
    () => new Map(characters.map((character, index) => [character.id, index])),
    [characters],
  );

  const edges = useMemo(
    () =>
      relations.flatMap((relation) => {
        const from = idToIndex.get(relation.source);
        const to = idToIndex.get(relation.target);
        if (from === undefined || to === undefined) return [];
        const label =
          relation.sourceToTarget?.trim() ||
          relation.description?.trim() ||
          "";
        if (!label) return [];
        return [{ from, to, label }];
      }),
    [idToIndex, relations],
  );

  const lineNodes = useMemo(
    () => layouts.map((layout) => ({ x: layout.centerX, y: layout.centerY })),
    [layouts],
  );

  const relationsLabel = (
    labels.relationsCount ?? "{{count}} relations"
  ).replace("{{count}}", String(relations.length));

  return (
    <div ref={containerRef} className="relative h-full min-h-0 w-full">
      {size.width > 0 && size.height > 0 ? (
        <TriangleConnectionLines
          containerWidth={size.width}
          containerHeight={size.height}
          edges={edges}
          nodes={lineNodes}
        />
      ) : null}

      <div className="absolute inset-0" style={{ zIndex: 2 }}>
        {characters.map((character) => {
          const layout = layoutById.get(character.id);
          if (!layout) return null;
          return (
            <div
              key={character.id}
              className="absolute"
              style={{
                left: layout.left,
                top: layout.top,
                transform: `scale(${NETWORK_CARD_SCALE})`,
                transformOrigin: "top left",
              }}
            >
              <NetworkCharacterCard
                character={character}
                selected={selectedId === character.id}
                appearance={appearances[character.id]}
                labels={labels}
                onSelect={() => onSelect(character.id)}
                onEdit={() => onEdit(character.id)}
              />
            </div>
          );
        })}
      </div>

      <div className="absolute bottom-3 left-3 z-[3] flex items-center gap-2 rounded bg-background/80 px-2 py-1 text-xs text-muted-foreground backdrop-blur-sm">
        <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
        {labels.networkLabel}
      </div>
      <div className="absolute bottom-3 right-3 z-[3] rounded bg-background/80 px-2 py-1 text-xs text-muted-foreground backdrop-blur-sm">
        {relationsLabel}
      </div>
    </div>
  );
}

function NetworkCharacterCard({
  character,
  selected,
  appearance,
  labels,
  onSelect,
  onEdit,
}: {
  character: LoroCharacter;
  selected: boolean;
  appearance?: CharacterAppearance;
  labels: CharacterNetworkViewProps["labels"];
  onSelect: () => void;
  onEdit: () => void;
}) {
  const displayName = character.name?.trim() || labels.unnamed;
  const color = normalizeCharacterColor(character.color);
  const meta = buildCharacterMeta(character, {
    gender: labels.gender,
    ageYears: labels.ageYears,
  });
  const avatar = character.avatar?.trim();

  return (
    <button
      type="button"
      onClick={onSelect}
      onDoubleClick={onEdit}
      className={[
        "flex flex-col overflow-hidden rounded-3xl border bg-background text-left shadow-sm transition-all",
        selected
          ? "border-primary/40 ring-2 ring-primary/15"
          : "border-border/60 hover:border-foreground/20 hover:shadow-md",
      ].join(" ")}
      style={{ width: NETWORK_CARD_WIDTH }}
    >
      <div className="p-2">
        <div
          className="relative aspect-square w-full overflow-hidden rounded-2xl"
          style={{ background: characterCardGradient(color) }}
        >
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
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

      <div className="flex items-center gap-1 px-3 pb-3">
        <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-border/80 bg-background px-1.5 text-xs text-foreground shadow-sm">
          <Film className="h-3 w-3 shrink-0" aria-hidden />
          {labels.scenes.replace("{{count}}", String(appearance?.sceneCount ?? 0))}
        </span>
        <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-border/80 bg-background px-1.5 text-xs text-foreground shadow-sm">
          <MessageCircle className="h-3 w-3 shrink-0" aria-hidden />
          {labels.lines.replace("{{count}}", String(appearance?.dialogueCount ?? 0))}
        </span>
      </div>
    </button>
  );
}
