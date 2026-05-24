"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import type { LoroCharacter, LoroScene, SceneMetric } from "@/lib/laper-loro";

type SceneEditLabels = {
  title: string;
  subtitle: string;
  close: string;
  statScene: string;
  statPages: string;
  statCharacters: string;
  statDialogues: string;
  content: string;
  sceneDescription: string;
  artRequirements: string;
  sceneDescriptionPlaceholder: string;
  artRequirementsPlaceholder: string;
  save: string;
};

type SceneEditSheetProps = {
  scene: LoroScene;
  sceneNumber: number;
  metric?: SceneMetric;
  characters: LoroCharacter[];
  labels: SceneEditLabels;
  onClose: () => void;
  onSave: (patch: Partial<LoroScene>) => void | Promise<void>;
};

const CAST_DOT_COLORS = [
  "#e85d5d",
  "#3b82f6",
  "#22c55e",
  "#a855f7",
  "#f59e0b",
  "#06b6d4",
] as const;

function formatScenePages(eighths: number): string {
  return `${eighths || 0}/8 pg`;
}

function sceneCastTags(
  metric: SceneMetric | undefined,
  characters: LoroCharacter[],
): { id: string; name: string; count: number; dotColor: string }[] {
  if (!metric) return [];
  const byId = new Map(characters.map((c) => [c.id, c]));
  return Object.entries(metric.characterDialogues)
    .map(([id, count], index) => {
      const character = byId.get(id);
      return {
        id,
        name: character?.name?.trim() || id,
        count,
        dotColor:
          character?.color?.trim() ||
          CAST_DOT_COLORS[index % CAST_DOT_COLORS.length],
      };
    })
    .sort((a, b) => b.count - a.count);
}

function EditTextCard({
  title,
  placeholder,
  value,
  onChange,
}: {
  title: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-white">
      <div className="border-b border-[#e5e7eb] bg-[#f3f4f6] px-3 py-2.5 text-sm font-medium text-[#171a19]">
        {title}
      </div>
      <textarea
        className="min-h-[148px] w-full resize-y border-0 bg-white px-3 py-3 text-sm leading-relaxed text-[#171a19] outline-none placeholder:text-[#9ca3af] focus:ring-0"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-xs text-[#9ca3af]">{label}</p>
      <p className="mt-0.5 text-base font-semibold tabular-nums text-[#171a19]">
        {value}
      </p>
    </div>
  );
}

/** Production scene edit modal (white panel, stats, cast tags, description + art). */
export function SceneEditSheet({
  scene,
  sceneNumber,
  metric,
  characters,
  labels,
  onClose,
  onSave,
}: SceneEditSheetProps) {
  const [description, setDescription] = useState(scene.description ?? "");
  const [artRequirements, setArtRequirements] = useState(
    scene.artRequirements ?? "",
  );
  const [saving, setSaving] = useState(false);

  const castTags = useMemo(
    () => sceneCastTags(metric, characters),
    [metric, characters],
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({ description, artRequirements });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="project-modal-wrapper fixed inset-0 z-[2000] flex justify-end bg-transparent px-6 pb-6 pt-14"
      role="dialog"
      aria-modal
      aria-labelledby="scene-edit-title"
    >
      <aside
        className="project-modal-content project-modal-edit-drawer flex h-[calc(100vh-80px)] max-h-[90vh] w-full max-w-[600px] flex-col overflow-hidden rounded-[24px] border border-[#e4e8e6]/60 bg-[#fcfdfc] shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[#e4e8e6] px-6 pb-4 pt-6">
          <div className="min-w-0">
            <h2
              id="scene-edit-title"
              className="text-xl font-semibold tracking-tight text-[#171a19]"
            >
              {labels.title}
            </h2>
            <p className="mt-1 text-sm text-[#6b7280]">
              {labels.subtitle.replace("{n}", String(sceneNumber))}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e4e8e6] bg-[#fcfdfc] text-[#6b7280] transition-colors hover:bg-[#f5f7f6] hover:text-[#171a19]"
            aria-label={labels.close}
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-6">
          <div className="flex gap-4">
            <StatCell label={labels.statScene} value={`#${sceneNumber}`} />
            <StatCell
              label={labels.statPages}
              value={formatScenePages(metric?.eighths ?? 0)}
            />
            <StatCell
              label={labels.statCharacters}
              value={String(metric?.characterCount ?? 0)}
            />
            <StatCell
              label={labels.statDialogues}
              value={String(metric?.dialogueCount ?? 0)}
            />
          </div>

          {castTags.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {castTags.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f4f6] px-2.5 py-1 text-xs font-medium text-[#374151]"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: tag.dotColor }}
                    aria-hidden
                  />
                  {tag.name} {tag.count}
                </span>
              ))}
            </div>
          ) : null}

          <h3 className="mb-3 mt-6 text-sm font-semibold text-[#171a19]">
            {labels.content}
          </h3>
          <div className="flex flex-col gap-4">
            <EditTextCard
              title={labels.sceneDescription}
              placeholder={labels.sceneDescriptionPlaceholder}
              value={description}
              onChange={setDescription}
            />
            <EditTextCard
              title={labels.artRequirements}
              placeholder={labels.artRequirementsPlaceholder}
              value={artRequirements}
              onChange={setArtRequirements}
            />
          </div>
        </div>

        <footer className="flex shrink-0 justify-end border-t border-[#e4e8e6] bg-[#fcfdfc] px-6 py-4">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#1a4a35] px-6 text-sm font-medium text-white transition-colors hover:brightness-110 disabled:opacity-60"
          >
            {labels.save}
          </button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
