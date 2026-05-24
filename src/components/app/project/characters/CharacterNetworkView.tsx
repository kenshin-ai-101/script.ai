"use client";

import type { LoroCharacter } from "@/lib/laper-loro";
import { normalizeCharacterColor } from "@/lib/character-entity";

type CharacterNetworkViewProps = {
  characters: LoroCharacter[];
  selectedId: string | null;
  unnamedLabel: string;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
};

/** Relationship canvas placeholder until Loro relation APIs ship. */
export function CharacterNetworkView({
  characters,
  selectedId,
  unnamedLabel,
  onSelect,
  onEdit,
}: CharacterNetworkViewProps) {
  return (
    <div className="h-full overflow-auto p-8">
      <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-6">
        {characters.map((character) => {
          const name = character.name?.trim() || unnamedLabel;
          const color = normalizeCharacterColor(character.color);
          const selected = character.id === selectedId;
          return (
            <button
              key={character.id}
              type="button"
              onClick={() => onSelect(character.id)}
              onDoubleClick={() => onEdit(character.id)}
              className={[
                "flex w-[168px] flex-col items-center gap-3 rounded-2xl border bg-background/95 p-4 shadow-sm transition-all",
                selected
                  ? "border-primary/40 ring-2 ring-primary/15"
                  : "border-[#e1e7e4] hover:border-foreground/20 hover:shadow-md",
              ].join(" ")}
            >
              <span
                className="flex h-14 w-14 items-center justify-center rounded-full text-sm font-semibold text-white shadow-sm"
                style={{ backgroundColor: color }}
              >
                {name.slice(0, 2).toUpperCase()}
              </span>
              <span className="max-w-full truncate text-sm font-medium text-[#171a19]">
                {name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
