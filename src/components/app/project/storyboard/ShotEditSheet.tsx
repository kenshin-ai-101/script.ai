"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { SHOT_MOVEMENT, SHOT_SIZE } from "@laper/loro";
import type { LoroShot } from "@/lib/laper-loro";
import { formatStoryboardShotId } from "@/lib/storyboard-labels";

export type ShotFormValues = {
  size: string;
  angle: string;
  movement: string;
  lens: string;
  duration: string;
  description: string;
  storyboardImage: string;
};

type ShotEditLabels = {
  title: string;
  close: string;
  shotNumber: string;
  size: string;
  angle: string;
  movement: string;
  lens: string;
  duration: string;
  description: string;
  imageUrl: string;
  save: string;
  delete: string;
  shotSize: Record<string, string>;
  shotMovement: Record<string, string>;
};

type ShotEditSheetProps = {
  shot: LoroShot;
  sceneIndex: number;
  shotIndex: number;
  labels: ShotEditLabels;
  onClose: () => void;
  onSave: (values: ShotFormValues) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
};

const SIZE_KEYS = Object.values(SHOT_SIZE);
const MOVEMENT_KEYS = Object.values(SHOT_MOVEMENT);

export function ShotEditSheet({
  shot,
  sceneIndex,
  shotIndex,
  labels,
  onClose,
  onSave,
  onDelete,
}: ShotEditSheetProps) {
  const [size, setSize] = useState(shot.size ?? "");
  const [angle, setAngle] = useState(shot.angle ?? "");
  const [movement, setMovement] = useState(shot.movement ?? "");
  const [lens, setLens] = useState(shot.lens ?? "");
  const [duration, setDuration] = useState(
    shot.duration != null ? String(shot.duration) : "",
  );
  const [description, setDescription] = useState(shot.description ?? "");
  const [storyboardImage, setStoryboardImage] = useState(
    shot.storyboardImage ?? "",
  );

  const shotNumber = formatStoryboardShotId(sceneIndex, shotIndex, shot);

  const values = useMemo<ShotFormValues>(
    () => ({
      size: size.trim(),
      angle: angle.trim(),
      movement: movement.trim(),
      lens: lens.trim(),
      duration: duration.trim(),
      description: description.trim(),
      storyboardImage: storyboardImage.trim(),
    }),
    [size, angle, movement, lens, duration, description, storyboardImage],
  );

  const handleSave = async () => {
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
              {labels.shotNumber}
            </p>
            <h2 className="mt-1 truncate text-lg font-medium tabular-nums text-[#111817]">
              {shotNumber}
            </h2>
            <p className="mt-0.5 text-sm text-[#6b7280]">{labels.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6b7280] hover:bg-[#f4f6f5]"
            aria-label={labels.close}
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#374151]">
              {labels.size}
            </span>
            <select
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#e1e7e4] bg-white px-3 text-sm text-[#111817]"
            >
              <option value="">—</option>
              {SIZE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {labels.shotSize[key] ?? key}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#374151]">
              {labels.angle}
            </span>
            <input
              value={angle}
              onChange={(e) => setAngle(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#e1e7e4] bg-white px-3 text-sm text-[#111817]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#374151]">
              {labels.movement}
            </span>
            <select
              value={movement}
              onChange={(e) => setMovement(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#e1e7e4] bg-white px-3 text-sm text-[#111817]"
            >
              <option value="">—</option>
              {MOVEMENT_KEYS.map((key) => (
                <option key={key} value={key}>
                  {labels.shotMovement[key] ?? key}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#374151]">
              {labels.lens}
            </span>
            <input
              value={lens}
              onChange={(e) => setLens(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#e1e7e4] bg-white px-3 text-sm text-[#111817]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#374151]">
              {labels.duration}
            </span>
            <input
              type="number"
              min={0}
              step={0.1}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#e1e7e4] bg-white px-3 text-sm text-[#111817]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#374151]">
              {labels.description}
            </span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-[#e1e7e4] bg-white px-3 py-2 text-sm text-[#111817]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#374151]">
              {labels.imageUrl}
            </span>
            <input
              value={storyboardImage}
              onChange={(e) => setStoryboardImage(e.target.value)}
              placeholder="https://"
              className="h-9 w-full rounded-lg border border-[#e1e7e4] bg-white px-3 text-sm text-[#111817]"
            />
          </label>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e1e7e4] px-5 py-4">
          {onDelete ? (
            <button
              type="button"
              onClick={() => void onDelete()}
              className="text-sm font-medium text-red-600 hover:text-red-700"
            >
              {labels.delete}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex h-9 items-center rounded-lg bg-[#111817] px-4 text-sm font-medium text-white hover:bg-[#1f2624]"
          >
            {labels.save}
          </button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
