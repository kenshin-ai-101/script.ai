"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { HoneycombColorPicker } from "@/components/app/project/characters/HoneycombColorPicker";
import type { LoroCharacter } from "@/lib/laper-loro";
import {
  DEFAULT_CHARACTER_COLOR,
  findDuplicateCharacterName,
  formatCharacterMessage,
  normalizeCharacterColor,
} from "@/lib/character-entity";

export type CharacterSheetMode = "create" | "edit";

export type CharacterFormValues = {
  name: string;
  color: string;
  gender: string;
  age: string;
  occupation: string;
  bio: string;
  imageNote: string;
};

type CharacterEditLabels = {
  title: string;
  description: string;
  close: string;
  name: string;
  namePlaceholder: string;
  color: string;
  gender: string;
  genderOptions: Record<string, string>;
  age: string;
  agePlaceholder: string;
  occupation: string;
  occupationPlaceholder: string;
  bio: string;
  bioPlaceholder: string;
  imageNote: string;
  imageNoteHint: string;
  imageNotePlaceholder: string;
  save: string;
  delete: string;
  nameRequired: string;
  duplicateNameMessage: string;
};

type CharacterEditSheetProps = {
  mode: CharacterSheetMode;
  character?: Partial<LoroCharacter>;
  existingCharacters: LoroCharacter[];
  labels: CharacterEditLabels;
  onClose: () => void;
  onSave: (values: CharacterFormValues) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
};

const GENDER_VALUES = ["unset", "male", "female", "other"] as const;

export function CharacterEditSheet({
  mode,
  character,
  existingCharacters,
  labels,
  onClose,
  onSave,
  onDelete,
}: CharacterEditSheetProps) {
  const [name, setName] = useState(character?.name ?? "");
  const [color, setColor] = useState(
    normalizeCharacterColor(character?.color ?? DEFAULT_CHARACTER_COLOR),
  );
  const [gender, setGender] = useState(character?.gender ?? "unset");
  const [age, setAge] = useState(character?.age ?? "");
  const [occupation, setOccupation] = useState(character?.occupation ?? "");
  const [bio, setBio] = useState(character?.bio ?? "");
  const [imageNote, setImageNote] = useState(character?.imageNote ?? "");
  const [nameError, setNameError] = useState<string | null>(null);

  const excludeId = mode === "edit" ? character?.id : undefined;

  const values = useMemo<CharacterFormValues>(
    () => ({
      name: name.trim(),
      color: normalizeCharacterColor(color),
      gender: gender || "unset",
      age: age.trim(),
      occupation: occupation.trim(),
      bio: bio.trim(),
      imageNote: imageNote.trim(),
    }),
    [name, color, gender, age, occupation, bio, imageNote],
  );

  const handleSave = async () => {
    if (!values.name) {
      setNameError(labels.nameRequired);
      return;
    }
    const duplicate = findDuplicateCharacterName(
      existingCharacters,
      values.name,
      excludeId,
    );
    if (duplicate) {
      setNameError(
        formatCharacterMessage(labels.duplicateNameMessage, values.name),
      );
      return;
    }
    setNameError(null);
    await onSave(values);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-stretch justify-end bg-black/20 backdrop-blur-[1px]">
      <button
        type="button"
        className="min-w-0 flex-1"
        aria-label={labels.close}
        onClick={onClose}
      />
      <aside className="flex h-full w-full max-w-md flex-col border-l border-[#e1e7e4] bg-[#fcfdfc] shadow-2xl">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[#e1e7e4] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#89928e]">
              {labels.description}
            </p>
            <h2 className="mt-1 truncate text-lg font-medium text-[#111817]">
              {labels.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#39433f] hover:bg-[#f4f6f5]"
            aria-label={labels.close}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <label className="mb-4 flex flex-col gap-1.5 text-sm">
            <span className="text-[#6b7370]">{labels.name}</span>
            <input
              className={[
                "rounded-lg border bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40",
                nameError ? "border-destructive" : "border-[#e4e8e6]",
              ].join(" ")}
              value={name}
              placeholder={labels.namePlaceholder}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(null);
              }}
            />
            {nameError ? (
              <p className="text-xs text-destructive" role="alert">
                {nameError}
              </p>
            ) : null}
          </label>

          <div className="mb-4 flex flex-col gap-1.5 text-sm">
            <span className="text-[#6b7370]">{labels.color}</span>
            <HoneycombColorPicker value={color} onChange={setColor} />
          </div>

          <label className="mb-4 flex flex-col gap-1.5 text-sm">
            <span className="text-[#6b7370]">{labels.gender}</span>
            <select
              className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              {GENDER_VALUES.map((value) => (
                <option key={value} value={value}>
                  {labels.genderOptions[value] ?? value}
                </option>
              ))}
            </select>
          </label>

          <label className="mb-4 flex flex-col gap-1.5 text-sm">
            <span className="text-[#6b7370]">{labels.age}</span>
            <input
              className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
              value={age}
              placeholder={labels.agePlaceholder}
              onChange={(e) => setAge(e.target.value)}
            />
          </label>

          <label className="mb-4 flex flex-col gap-1.5 text-sm">
            <span className="text-[#6b7370]">{labels.occupation}</span>
            <input
              className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
              value={occupation}
              placeholder={labels.occupationPlaceholder}
              onChange={(e) => setOccupation(e.target.value)}
            />
          </label>

          <label className="mb-4 flex flex-col gap-1.5 text-sm">
            <span className="text-[#6b7370]">{labels.bio}</span>
            <textarea
              className="min-h-[120px] rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
              value={bio}
              placeholder={labels.bioPlaceholder}
              onChange={(e) => setBio(e.target.value)}
            />
          </label>

          <label className="mb-4 flex flex-col gap-1.5 text-sm">
            <span className="text-[#6b7370]">{labels.imageNote}</span>
            <p className="text-xs leading-relaxed text-[#89928e]">
              {labels.imageNoteHint}
            </p>
            <textarea
              className="min-h-[88px] rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
              value={imageNote}
              placeholder={labels.imageNotePlaceholder}
              onChange={(e) => setImageNote(e.target.value)}
            />
          </label>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[#e1e7e4] px-5 py-4">
          {mode === "edit" && onDelete ? (
            <button
              type="button"
              onClick={() => void onDelete()}
              className="text-sm text-destructive hover:underline"
            >
              {labels.delete}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {labels.save}
          </button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
