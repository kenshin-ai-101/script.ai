"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  onAutoSave: (content: string) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
};

const AUTO_SAVE_MS = 450;

/** Memo modal — autofocus, 450ms debounced save + blur flush to Loro. */
export function MemoFormModal({
  mode,
  timestampMinutes,
  initialContent,
  labels,
  onClose,
  onAutoSave,
  onDelete,
}: MemoFormModalProps) {
  const [content, setContent] = useState(initialContent);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const latestContent = useRef(initialContent);
  const onAutoSaveRef = useRef(onAutoSave);

  useEffect(() => {
    onAutoSaveRef.current = onAutoSave;
  }, [onAutoSave]);

  useEffect(() => {
    setContent(initialContent);
    latestContent.current = initialContent;
    setConfirmDelete(false);
  }, [initialContent, mode]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  const flushSave = useCallback(async (next: string) => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    latestContent.current = next;
    await onAutoSaveRef.current(next);
  }, []);

  const scheduleSave = useCallback((next: string) => {
    setContent(next);
    latestContent.current = next;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      void onAutoSaveRef.current(next);
    }, AUTO_SAVE_MS);
  }, []);

  const handleClose = () => {
    void flushSave(latestContent.current).finally(onClose);
  };

  const handleSave = async () => {
    if (!latestContent.current.trim() || saving) return;
    setSaving(true);
    try {
      await flushSave(latestContent.current);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await onDelete();
    } finally {
      setDeleting(false);
    }
  };

  const title = mode === "create" ? labels.createTitle : labels.detailTitle;
  const primaryLabel = mode === "create" ? labels.publish : labels.save;
  const canSave = content.trim().length > 0 && !saving && !deleting;
  const timestampText = labels.timestampLabel.replace(
    "{{time}}",
    String(Math.max(0, Math.round(timestampMinutes))),
  );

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
        onClick={handleClose}
      />
      <MemoDialogPanel
        labels={labels}
        title={title}
        timestampText={timestampText}
        content={content}
        textareaRef={textareaRef}
        mode={mode}
        onDelete={onDelete}
        confirmDelete={confirmDelete}
        deleting={deleting}
        onClose={handleClose}
        onScheduleSave={scheduleSave}
        onBlurSave={() => void flushSave(latestContent.current)}
        onDeleteClick={() => void handleDelete()}
        primaryLabel={primaryLabel}
        canSave={canSave}
        saving={saving}
        onSave={() => void handleSave()}
      />
    </div>,
    document.body,
  );
}

function MemoDialogPanel({
  labels,
  title,
  timestampText,
  content,
  textareaRef,
  mode,
  onDelete,
  confirmDelete,
  deleting,
  onClose,
  onScheduleSave,
  onBlurSave,
  onDeleteClick,
  primaryLabel,
  canSave,
  saving,
  onSave,
}: {
  labels: MemoFormModalLabels;
  title: string;
  timestampText: string;
  content: string;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  mode: "create" | "edit";
  onDelete?: () => void | Promise<void>;
  confirmDelete: boolean;
  deleting: boolean;
  onClose: () => void;
  onScheduleSave: (next: string) => void;
  onBlurSave: () => void;
  onDeleteClick: () => void;
  primaryLabel: string;
  canSave: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  return (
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
            ref={textareaRef}
            className="mt-1 min-h-[200px] w-full resize-none rounded-lg border border-[#e4e8e6] bg-white px-3 py-2.5 text-[14px] leading-relaxed text-[#171a19] outline-none focus:border-[#1f5a42]/40"
            value={content}
            placeholder={labels.placeholder}
            onChange={(e) => onScheduleSave(e.target.value)}
            onBlur={onBlurSave}
          />
        </label>
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[#e4e8e6] px-6 py-4">
        {mode === "edit" && onDelete ? (
          <button
            type="button"
            onClick={onDeleteClick}
            disabled={deleting || saving}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#c45c26] hover:underline disabled:opacity-50"
            title={confirmDelete ? labels.deleteMessage : labels.deleteTitle}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {confirmDelete ? labels.delete : labels.deleteTitle}
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onSave}
          disabled={!canSave}
          className="ml-auto inline-flex h-9 items-center rounded-lg bg-[#1d503c] px-5 text-[13px] font-medium text-white hover:bg-[#184331] disabled:opacity-50"
        >
          {primaryLabel}
        </button>
      </footer>
    </div>
  );
}
