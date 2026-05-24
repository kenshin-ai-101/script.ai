"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { HoneycombColorPicker } from "@/components/app/project/characters/HoneycombColorPicker";
import type { LoroProp } from "@/lib/laper-loro";
import { normalizeCharacterColor } from "@/lib/character-entity";
import {
  DEFAULT_PROP_COLOR,
  findDuplicatePropName,
  formatPropDuplicateMessage,
  normalizePropColor,
} from "@/lib/prop-entity";

export type PropSheetMode = "create" | "edit";

export type PropFormValues = {
  name: string;
  category: string;
  description: string;
  color: string;
  imageNote: string;
};

type PropEditLabels = {
  title: string;
  description: string;
  close: string;
  name: string;
  namePlaceholder: string;
  color: string;
  category: string;
  categoryPlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  imageNote: string;
  imageNoteHint: string;
  imageNotePlaceholder: string;
  save: string;
  delete: string;
  nameRequired: string;
  duplicateNameMessage: string;
};

type PropEditSheetProps = {
  mode: PropSheetMode;
  prop?: LoroProp;
  existingProps: LoroProp[];
  labels: PropEditLabels;
  onClose: () => void;
  onSave: (values: PropFormValues) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
};

export function PropEditSheet({
  mode,
  prop,
  existingProps,
  labels,
  onClose,
  onSave,
  onDelete,
}: PropEditSheetProps) {
  const [name, setName] = useState(prop?.name ?? "");
  const [category, setCategory] = useState(prop?.category ?? "");
  const [description, setDescription] = useState(prop?.description ?? "");
  const [color, setColor] = useState(
    normalizeCharacterColor(prop?.color ?? DEFAULT_PROP_COLOR),
  );
  const [imageNote, setImageNote] = useState(prop?.imageNote ?? "");
  const [nameError, setNameError] = useState<string | null>(null);

  const excludeId = mode === "edit" ? prop?.id : undefined;

  const values = useMemo<PropFormValues>(
    () => ({
      name: name.trim(),
      category: category.trim(),
      description: description.trim(),
      color: normalizePropColor(color),
      imageNote: imageNote.trim(),
    }),
    [name, category, description, color, imageNote],
  );

  const handleSave = async () => {
    if (!values.name) {
      setNameError(labels.nameRequired);
      return;
    }
    const duplicate = findDuplicatePropName(existingProps, values.name, excludeId);
    if (duplicate) {
      setNameError(
        formatPropDuplicateMessage(labels.duplicateNameMessage, values.name),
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
            <span className="text-[#6b7370]">{labels.category}</span>
            <input
              className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
              value={category}
              placeholder={labels.categoryPlaceholder}
              onChange={(e) => setCategory(e.target.value)}
            />
          </label>

          <label className="mb-4 flex flex-col gap-1.5 text-sm">
            <span className="text-[#6b7370]">{labels.descriptionLabel}</span>
            <textarea
              className="min-h-[120px] rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 text-[#171a19] outline-none focus:border-[#1f5a42]/40"
              value={description}
              placeholder={labels.descriptionPlaceholder}
              onChange={(e) => setDescription(e.target.value)}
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
