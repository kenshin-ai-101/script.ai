"use client";

import { useEffect, useRef, useState } from "react";

import type { LoroBeat } from "@/lib/laper-loro";

type BeatEditorRowProps = {
  beat: LoroBeat;
  namePlaceholder: string;
  descriptionPlaceholder: string;
  unnamedLabel: string;
  onSave: (beatId: string, patch: { name: string; description: string }) => void;
};

function BeatEditorRow({
  beat,
  namePlaceholder,
  descriptionPlaceholder,
  unnamedLabel,
  onSave,
}: BeatEditorRowProps) {
  const [name, setName] = useState(beat.name ?? "");
  const [description, setDescription] = useState(beat.description ?? "");
  const saveTimer = useRef<number | null>(null);

  useEffect(() => {
    setName(beat.name ?? "");
    setDescription(beat.description ?? "");
  }, [beat.id, beat.name, beat.description]);

  const flushSave = (nextName: string, nextDescription: string) => {
    onSave(beat.id, { name: nextName, description: nextDescription });
  };

  const scheduleSave = (nextName: string, nextDescription: string) => {
    if (saveTimer.current != null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      flushSave(nextName, nextDescription);
    }, 450);
  };

  useEffect(
    () => () => {
      if (saveTimer.current != null) window.clearTimeout(saveTimer.current);
    },
    [],
  );

  return (
    <section className="border-b border-[#e8ecea] py-5 last:border-b-0">
      <input
        type="text"
        value={name}
        placeholder={namePlaceholder}
        aria-label={namePlaceholder}
        onChange={(e) => {
          const next = e.target.value;
          setName(next);
          scheduleSave(next, description);
        }}
        onBlur={() => flushSave(name.trim() || unnamedLabel, description)}
        className="w-full border-0 bg-transparent p-0 text-[15px] font-semibold leading-snug text-[#171a19] outline-none placeholder:text-[#b0bab4]"
      />
      <textarea
        value={description}
        placeholder={descriptionPlaceholder}
        aria-label={descriptionPlaceholder}
        rows={4}
        onChange={(e) => {
          const next = e.target.value;
          setDescription(next);
          scheduleSave(name, next);
        }}
        onBlur={() => flushSave(name.trim() || unnamedLabel, description)}
        className="mt-2 w-full resize-none border-0 bg-transparent p-0 text-[14px] leading-relaxed text-[#39433f] outline-none placeholder:text-[#b0bab4]"
      />
    </section>
  );
}

type BeatEditorListProps = {
  beats: LoroBeat[];
  namePlaceholder: string;
  descriptionPlaceholder: string;
  unnamedLabel: string;
  onSaveBeat: (
    beatId: string,
    patch: { name: string; description: string },
  ) => void;
};

/** Beats tab — inline title + description editors (production beats list). */
export function BeatEditorList({
  beats,
  namePlaceholder,
  descriptionPlaceholder,
  unnamedLabel,
  onSaveBeat,
}: BeatEditorListProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#fbfcfc] px-6 py-2">
      <div className="mx-auto max-w-3xl">
        {beats.map((beat) => (
          <BeatEditorRow
            key={beat.id}
            beat={beat}
            namePlaceholder={namePlaceholder}
            descriptionPlaceholder={descriptionPlaceholder}
            unnamedLabel={unnamedLabel}
            onSave={onSaveBeat}
          />
        ))}
      </div>
    </div>
  );
}
