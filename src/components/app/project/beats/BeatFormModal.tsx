"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, X } from "lucide-react";

import type { LoroBeat } from "@/lib/laper-loro";
import {
  BEAT_COLOR_OPTIONS,
  beatColorOptionForHex,
} from "@/lib/beat-color-options";
import { formatBeatTimeRange } from "@/lib/beat-board-labels";

export type BeatFormDraft = {
  name: string;
  description: string;
  startTime: number;
  endTime: number;
  color: string;
};

export type BeatFormModalLabels = {
  close: string;
  newTitle: string;
  newSubtitle: string;
  editTitle: string;
  editSubtitle: string;
  basicInfo: string;
  basicInfoHint: string;
  beatName: string;
  nameHint: string;
  color: string;
  colorHint: string;
  description: string;
  descriptionPlaceholder: string;
  namePlaceholder: string;
  startTime: string;
  endTime: string;
  timeRange: string;
  confirmAdd: string;
  save: string;
  delete: string;
};

type BeatFormModalProps = {
  mode: "create" | "edit";
  initial: BeatFormDraft;
  labels: BeatFormModalLabels;
  onClose: () => void;
  onConfirm: (draft: BeatFormDraft) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
};

function SectionCard({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#e4e8e6] bg-[#f6f8f7] p-4">
      <div className="mb-3">
        <h3 className="text-[13px] font-semibold text-[#171a19]">{title}</h3>
        {hint ? (
          <p className="mt-0.5 text-[12px] text-[#89928e]">{hint}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/** Production right drawer — create / edit beat before list updates. */
export function BeatFormModal({
  mode,
  initial,
  labels,
  onClose,
  onConfirm,
  onDelete,
}: BeatFormModalProps) {
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [startTime, setStartTime] = useState(String(initial.startTime));
  const [endTime, setEndTime] = useState(String(initial.endTime));
  const [colorHex, setColorHex] = useState(initial.color);
  const [colorOpen, setColorOpen] = useState(false);
  const colorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setName(initial.name);
    setDescription(initial.description);
    setStartTime(String(initial.startTime));
    setEndTime(String(initial.endTime));
    setColorHex(initial.color);
  }, [initial]);

  useEffect(() => {
    if (!colorOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!colorRef.current?.contains(event.target as Node)) {
        setColorOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [colorOpen]);

  const selectedColor = beatColorOptionForHex(colorHex);
  const rangeLabel = useMemo(() => {
    const start = Number(startTime) || 0;
    const end = Number(endTime) || 0;
    return formatBeatTimeRange(start, end);
  }, [startTime, endTime]);

  const title = mode === "create" ? labels.newTitle : labels.editTitle;
  const subtitle =
    mode === "create" ? labels.newSubtitle : labels.editSubtitle;
  const primaryLabel = mode === "create" ? labels.confirmAdd : labels.save;

  const submit = () => {
    const start = Number(startTime) || 0;
    const end = Math.max(start + 0.5, Number(endTime) || start + 5);
    void onConfirm({
      name: name.trim(),
      description: description.trim(),
      startTime: start,
      endTime: end,
      color: colorHex,
    });
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="project-modal-wrapper fixed inset-0 z-[2000] flex justify-end bg-transparent px-6 pb-6 pt-14"
      role="dialog"
      aria-modal="true"
      aria-labelledby="beat-form-title"
    >
      <aside
        className="project-modal-content project-modal-edit-drawer flex h-[calc(100vh-80px)] max-h-[90vh] w-full max-w-[600px] flex-col overflow-hidden rounded-[24px] border border-[#e4e8e6]/60 bg-[#fcfdfc] shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[#e4e8e6] px-6 pb-4 pt-6">
          <div className="min-w-0">
            <h2
              id="beat-form-title"
              className="text-xl font-semibold tracking-tight text-[#171a19]"
            >
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#6b7280]">{subtitle}</p>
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

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-6">
          <SectionCard title={labels.basicInfo} hint={labels.basicInfoHint}>
            <div className="space-y-4">
              <label className="flex flex-col gap-1">
                <span className="text-[13px] font-medium text-[#171a19]">
                  {labels.beatName}
                </span>
                <span className="text-[12px] text-[#89928e]">
                  {labels.nameHint}
                </span>
                <input
                  className="mt-1 rounded-lg border border-[#e4e8e6] bg-white px-3 py-2.5 text-[14px] text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                  value={name}
                  placeholder={labels.namePlaceholder}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </label>

              <div ref={colorRef} className="relative">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[13px] font-medium text-[#171a19]">
                      {labels.color}
                    </span>
                    <p className="text-[12px] text-[#89928e]">
                      {labels.colorHint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setColorOpen((open) => !open)}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e4e8e6] bg-white px-3 text-[13px] text-[#171a19] shadow-sm hover:bg-[#f4f6f5]"
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: selectedColor.hex }}
                    />
                    {selectedColor.label}
                    <ChevronDown className="h-4 w-4 text-[#89928e]" />
                  </button>
                </div>
                {colorOpen ? (
                  <ul className="absolute right-0 top-full z-10 mt-1 max-h-48 w-52 overflow-auto rounded-lg border border-[#e4e8e6] bg-white py-1 shadow-lg">
                    {BEAT_COLOR_OPTIONS.map((option) => (
                      <li key={option.hex}>
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] hover:bg-[#f4f6f5]"
                          onClick={() => {
                            setColorHex(option.hex);
                            setColorOpen(false);
                          }}
                        >
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: option.hex }}
                          />
                          {option.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div>
                <p className="mb-2 text-[12px] tabular-nums text-[#89928e]">
                  {labels.timeRange}: {rangeLabel}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-[#6b7370]">{labels.startTime}</span>
                    <input
                      className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 tabular-nums text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-[#6b7370]">{labels.endTime}</span>
                    <input
                      className="rounded-lg border border-[#e4e8e6] bg-white px-3 py-2 tabular-nums text-[#171a19] outline-none focus:border-[#1f5a42]/40"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard title={labels.description}>
            <textarea
              className="min-h-[120px] w-full rounded-lg border border-[#e4e8e6] bg-white px-3 py-2.5 text-[14px] leading-relaxed text-[#171a19] outline-none focus:border-[#1f5a42]/40"
              value={description}
              placeholder={labels.descriptionPlaceholder}
              onChange={(e) => setDescription(e.target.value)}
            />
          </SectionCard>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[#e4e8e6] px-6 py-4">
          {mode === "edit" && onDelete ? (
            <button
              type="button"
              onClick={() => void onDelete()}
              className="text-[13px] font-medium text-[#c45c26] hover:underline"
            >
              {labels.delete}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={submit}
            className="ml-auto inline-flex h-9 items-center rounded-lg bg-[#1d503c] px-5 text-[13px] font-medium text-white hover:bg-[#184331]"
          >
            {primaryLabel}
          </button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
