"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { PunchedPaperPage } from "@/components/app/project/beats/PunchedPaperPage";
import type { LoroBeat } from "@/lib/laper-loro";

type BeatEditorListViewProps = {
  beats: LoroBeat[];
  selectedBeatId: string | null;
  labels: {
    editorTitle: string;
    namePlaceholder: string;
    descriptionPlaceholder: string;
  };
  dateLabel: string;
  onSelectBeat: (beatId: string) => void;
  onUpdateBeat: (
    beatId: string,
    patch: Pick<LoroBeat, "name" | "description">,
  ) => void | Promise<void>;
};

function formatBeatEditorDate(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yy = String(now.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

function BeatEditorRow({
  beat,
  index,
  selected,
  labels,
  onSelect,
  onUpdate,
}: {
  beat: LoroBeat;
  index: number;
  selected: boolean;
  labels: BeatEditorListViewProps["labels"];
  onSelect: () => void;
  onUpdate: (patch: Pick<LoroBeat, "name" | "description">) => void;
}) {
  const [name, setName] = useState(beat.name ?? "");
  const [description, setDescription] = useState(beat.description ?? "");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setName(beat.name ?? "");
    setDescription(beat.description ?? "");
  }, [beat.id, beat.name, beat.description]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const scheduleSave = useCallback(
    (nextName: string, nextDescription: string) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        onUpdate({ name: nextName, description: nextDescription });
      }, 450);
    },
    [onUpdate],
  );

  const flushSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    onUpdate({ name, description });
  }, [name, description, onUpdate]);

  return (
    <section
      className={[
        "border-b border-[#e8ece9]/80 py-5 last:border-b-0",
        selected ? "-mx-2 rounded-sm bg-[#f7faf8]/60 px-2" : "",
      ].join(" ")}
      onFocus={onSelect}
    >
      <p className="mb-1 font-[family-name:var(--font-mono,ui-monospace)] text-[11px] tabular-nums text-[#aeb8b2]">
        {index + 1}.
      </p>
      <input
        value={name}
        placeholder={labels.namePlaceholder}
        onChange={(e) => {
          const next = e.target.value;
          setName(next);
          scheduleSave(next, description);
        }}
        onBlur={flushSave}
        className="mb-2 w-full border-0 bg-transparent font-[family-name:var(--font-screenplay,var(--font-serif,ui-serif))] text-[17px] font-medium leading-8 text-[#171a19] outline-none placeholder:text-[#aeb8b2]"
      />
      <textarea
        value={description}
        placeholder={labels.descriptionPlaceholder}
        onChange={(e) => {
          const next = e.target.value;
          setDescription(next);
          scheduleSave(name, next);
        }}
        onBlur={flushSave}
        rows={4}
        className="w-full resize-none border-0 bg-transparent font-[family-name:var(--font-screenplay,var(--font-serif,ui-serif))] text-[14px] leading-8 text-[#39433f] outline-none placeholder:text-[#aeb8b2]"
      />
    </section>
  );
}

/** Beats tab — punched notebook with inline beat copy editing. */
export function BeatEditorListView({
  beats,
  selectedBeatId,
  labels,
  dateLabel,
  onSelectBeat,
  onUpdateBeat,
}: BeatEditorListViewProps) {
  const editorDate = dateLabel.trim() || formatBeatEditorDate();

  return (
    <PunchedPaperPage
      title={labels.editorTitle}
      dateLabel={editorDate}
      variant="lined"
      maxWidthClassName="max-w-[760px]"
    >
      <div className="mt-4">
        {beats.map((beat, index) => (
          <BeatEditorRow
            key={beat.id}
            beat={beat}
            index={index}
            selected={selectedBeatId === beat.id}
            labels={labels}
            onSelect={() => onSelectBeat(beat.id)}
            onUpdate={(patch) => void onUpdateBeat(beat.id, patch)}
          />
        ))}
      </div>
    </PunchedPaperPage>
  );
}
