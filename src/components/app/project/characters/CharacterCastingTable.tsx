"use client";

import { CharacterAvatar } from "@/components/app/project/characters/CharacterAvatar";
import type { CharacterAppearance } from "@/lib/character-stats";
import type { LoroCharacter } from "@/lib/laper-loro";
import { genderLabel } from "@/lib/character-entity";

type CharacterCastingTableProps = {
  characters: LoroCharacter[];
  appearances: Record<string, CharacterAppearance>;
  selectedId: string | null;
  columns: {
    name: string;
    gender: string;
    age: string;
    occupation: string;
    sceneCount: string;
    dialogueCount: string;
  };
  labels: {
    unnamed: string;
    gender: Record<string, string>;
    sceneUnit: string;
    lineUnit: string;
  };
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
};

export function CharacterCastingTable({
  characters,
  appearances,
  selectedId,
  columns,
  labels,
  onSelect,
  onEdit,
}: CharacterCastingTableProps) {
  return (
    <div className="min-h-0 flex-1 overflow-auto bg-[#fcfdfc]">
      <table className="w-full min-w-[720px] border-collapse text-[13px]">
        <thead>
          <tr className="h-12 border-b border-[#e1e7e4] text-left text-[13px] font-medium text-[#6f7773]">
            <th className="px-6 font-medium">{columns.name}</th>
            <th className="w-[120px] px-4 font-medium">{columns.gender}</th>
            <th className="w-[88px] px-4 font-medium">{columns.age}</th>
            <th className="w-[180px] px-4 font-medium">{columns.occupation}</th>
            <th className="w-[100px] px-4 font-medium">{columns.sceneCount}</th>
            <th className="w-[100px] px-6 font-medium">{columns.dialogueCount}</th>
          </tr>
        </thead>
        <tbody>
          {characters.map((character) => {
            const selected = character.id === selectedId;
            const appearance = appearances[character.id];
            return (
              <tr
                key={character.id}
                className={[
                  "cursor-pointer border-b border-[#eef1ef] transition-colors",
                  selected ? "bg-[#f3f7f5]" : "hover:bg-[#f8faf9]",
                ].join(" ")}
                onClick={() => onSelect(character.id)}
                onDoubleClick={() => onEdit(character.id)}
              >
                <td className="px-6 py-3">
                  <div className="flex items-center gap-2.5 font-medium text-[#171a19]">
                    <CharacterAvatar character={character} size={32} />
                    <span className="truncate">
                      {character.name?.trim() || labels.unnamed}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-[#5c6561]">
                  {genderLabel(character.gender, labels.gender) || "—"}
                </td>
                <td className="px-4 py-3 text-[#5c6561]">
                  {character.age?.trim() || "—"}
                </td>
                <td className="max-w-[220px] truncate px-4 py-3 text-[#5c6561]">
                  {character.occupation?.trim() || "—"}
                </td>
                <td className="px-4 py-3 text-[#5c6561]">
                  {appearance?.sceneCount ?? 0}
                  {labels.sceneUnit}
                </td>
                <td className="px-6 py-3 text-[#5c6561]">
                  {appearance?.dialogueCount ?? 0}
                  {labels.lineUnit}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
