"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  CollabAccessModes,
  setProjectCollabAccessMode,
  setProjectCollabViewerCanExport,
  type CollabAccessMode,
} from "@/lib/laper-api";

type ProjectCollabAccessModalProps = {
  projectId: string;
  accessMode: CollabAccessMode;
  viewerCanExport: boolean;
  isOwner: boolean;
  onClose: () => void;
  onChanged: () => Promise<unknown>;
};

function AccessModeOption({
  active,
  title,
  description,
  disabled,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={[
        "w-full rounded-md px-3 py-3 text-left transition-colors",
        disabled ? "cursor-default opacity-60" : "hover:bg-accent/40",
        active ? "bg-accent/30" : "",
      ].join(" ")}
    >
      <span className="flex items-start gap-3">
        <span
          className={[
            "relative mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
            active ? "border-primary" : "border-border",
          ].join(" ")}
        >
          {active ? (
            <span className="h-2 w-2 rounded-full bg-primary" />
          ) : null}
        </span>
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block text-sm text-foreground">{title}</span>
          <span className="block text-xs leading-relaxed text-muted-foreground">
            {description}
          </span>
        </span>
      </span>
    </button>
  );
}

function ExportToggle({
  checked,
  title,
  description,
  disabled,
  onClick,
}: {
  checked: boolean;
  title: string;
  description: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "flex w-full items-start gap-3 rounded-md px-3 py-2 text-left transition-colors",
        disabled ? "cursor-default opacity-60" : "hover:bg-accent/40",
      ].join(" ")}
    >
      <span
        className={[
          "relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
          checked ? "border-primary bg-primary" : "border-border bg-background",
        ].join(" ")}
      >
        {checked ? (
          <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 text-primary-foreground">
            <path
              d="M1 5 L4 8 L9 2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </span>
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="block text-sm text-foreground">{title}</span>
        <span className="block text-xs leading-relaxed text-muted-foreground">
          {description}
        </span>
      </span>
    </button>
  );
}

/** Production `kr` — link access permissions modal. */
export function ProjectCollabAccessModal({
  projectId,
  accessMode,
  viewerCanExport,
  isOwner,
  onClose,
  onChanged,
}: ProjectCollabAccessModalProps) {
  const { dict } = useDictionary();
  const c = dict.collab;
  const p = dict.app.project;

  const initialMode = Object.values(CollabAccessModes).includes(accessMode)
    ? accessMode
    : CollabAccessModes.AnyoneCanView;

  const [mode, setMode] = useState<CollabAccessMode>(initialMode);
  const [exportEnabled, setExportEnabled] = useState(!!viewerCanExport);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setExportEnabled(!!viewerCanExport);
  }, [initialMode, viewerCanExport]);

  const isViewMode = mode === CollabAccessModes.AnyoneCanView;
  const dirty = useMemo(
    () =>
      mode !== initialMode ||
      (mode === CollabAccessModes.AnyoneCanView &&
        exportEnabled !== !!viewerCanExport),
    [mode, initialMode, exportEnabled, viewerCanExport],
  );

  const save = useCallback(async () => {
    if (!isOwner || !dirty) return;
    setSaving(true);
    try {
      if (mode !== initialMode) {
        await setProjectCollabAccessMode(projectId, mode);
      }
      if (mode === CollabAccessModes.AnyoneCanView && exportEnabled !== viewerCanExport) {
        await setProjectCollabViewerCanExport(projectId, exportEnabled);
      }
      await onChanged();
      onClose();
    } finally {
      setSaving(false);
    }
  }, [
    dirty,
    exportEnabled,
    initialMode,
    isOwner,
    mode,
    onChanged,
    onClose,
    projectId,
    viewerCanExport,
  ]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[2100] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={p.cancel}
        onClick={() => {
          if (!saving) onClose();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 flex w-full max-w-[520px] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
          <h2 className="text-lg font-medium text-foreground">
            {c.whoCanAccess}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent"
            aria-label={p.cancel}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 px-6 py-4">
          <div className="space-y-1">
            <AccessModeOption
              active={mode === CollabAccessModes.AnyoneCanView}
              title={c.modeAnyoneCanView}
              description={c.modeAnyoneCanViewDesc}
              disabled={!isOwner}
              onClick={() => setMode(CollabAccessModes.AnyoneCanView)}
            />
            <AccessModeOption
              active={mode === CollabAccessModes.AnyoneCanEdit}
              title={c.modeAnyoneCanEdit}
              description={c.modeAnyoneCanEditDesc}
              disabled={!isOwner}
              onClick={() => setMode(CollabAccessModes.AnyoneCanEdit)}
            />
            <AccessModeOption
              active={mode === CollabAccessModes.InvitedOnly}
              title={c.modeInvitedOnly}
              description={c.modeInvitedOnlyDesc}
              disabled={!isOwner}
              onClick={() => setMode(CollabAccessModes.InvitedOnly)}
            />
          </div>

          <div
            className={[
              "space-y-1 border-t border-border/50 pt-4",
              isViewMode ? "" : "opacity-50",
            ].join(" ")}
          >
            <p className="text-sm font-medium text-foreground">{c.advanced}</p>
            <ExportToggle
              checked={isViewMode && exportEnabled}
              title={c.exportAllowed}
              description={c.exportAllowedDesc}
              disabled={!isOwner || !isViewMode}
              onClick={() => setExportEnabled((v) => !v)}
            />
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            {c.accessModelHint}
          </p>
        </div>

        <footer className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
          <Button
            variant="secondary"
            size="medium"
            onClick={onClose}
            disabled={saving}
          >
            {p.cancel}
          </Button>
          <Button
            variant="primary"
            size="medium"
            onClick={() => void save()}
            disabled={!isOwner || !dirty}
            loading={saving}
          >
            {p.save}
          </Button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
