"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Trash2, X } from "lucide-react";

export type MemoFormModalLabels = {
  close: string;
  createTitle: string;
  detailTitle: string;
  timestampLabel: string;
  contentLabel: string;
  contentHint: string;
  placeholder: string;
  publish: string;
  save: string;
  deleteTitle: string;
  deleteMessage: string;
  delete: string;
};

type MemoFormModalProps = {
  mode: "create" | "edit";
  timestampMinutes: number;
  initialContent: string;
  labels: MemoFormModalLabels;
  onClose: () => void;
  onSubmit: (content: string) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
};

/** Production memo modal — timestamp label, post-style content, publish / save. */
export function MemoFormModal({
  mode,
  timestampMinutes,
  initialContent,
  labels,
  onClose,
  onSubmit,
  onDelete,
}: MemoFormModalProps) {
  const [content, setContent] = useState(initialContent);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setContent(initialContent);
    setConfirmDelete(false);
  }, [initialContent, mode]);

  const title = mode === "create" ? labels.createTitle : labels.detailTitle;
  const primaryLabel = mode === "create" ? labels.publish : labels.save;
  const timestampText = labels.timestampLabel.replace(
    "{{time}}",
    String(Math.max(0, Math.round(timestampMinutes))),
  );
  const canSubmit = content.trim().length > 0 && !submitting;

  const submit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onSubmit(content.trim());
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSubmitting(true);
    try {
      await onDelete();
    } finally {
      setSubmitting(false);
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/20 p-4 backdrop-blur-[1px]"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0"
        aria-label={labels.close}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="memo-form-title"
        className="relative flex max-h-[min(640px,90vh)] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-[#e4e8e6] bg-[#fcfdfc] shadow-[0_24px_64px_rgba(15,23,42,0.18)]"
      >
        <header className="flex shrink-0 items-start justify-between gap-3 px-6 pb-2 pt-5">
          <div className="min-w-0 pr-2">
            <h2
              id="memo-form-title"
              className="text-[22px] font-semibold leading-tight text-[#111817]"
            >
              {title}
            </h2>
            <p className="mt-1 text-[13px] tabular-nums text-[#6b7370]">
              {timestampText}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e4e8e6] bg-white text-[#39433f] shadow-sm hover:bg-[#f4f6f5]"
            aria-label={labels.close}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-[#171a19]">
              {labels.contentLabel}
            </span>
            <span className="text-[12px] text-[#89928e]">{labels.contentHint}</span>
            <textarea
              className="mt-1 min-h-[200px] w-full resize-none rounded-lg border border-[#e4e8e6] bg-white px-3 py-2.5 text-[14px] leading-relaxed text-[#171a19] outline-none focus:border-[#1f5a42]/40"
              value={content}
              placeholder={labels.placeholder}
              onChange={(e) => setContent(e.target.value)}
              autoFocus
            />
          </label>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[#e4e8e6] px-6 py-4">
          {mode === "edit" && onDelete ? (
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#c45c26] hover:underline disabled:opacity-50"
              title={
                confirmDelete ? labels.deleteMessage : labels.deleteTitle
              }
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmDelete ? labels.delete : labels.deleteTitle}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!canSubmit}
            className="ml-auto inline-flex h-9 items-center rounded-lg bg-[#1d503c] px-5 text-[13px] font-medium text-white hover:bg-[#184331] disabled:opacity-50"
          >
            {primaryLabel}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
