"use client";

import { useEffect, useId, useRef, useState, type SyntheticEvent } from "react";
import { FolderOpen, MoreHorizontal, Pencil, Trash2, X } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";

type ProjectCardActionsMenuProps = {
  title: string;
  onOpen: () => void;
  onRenamed: (title: string) => void | Promise<void>;
  onDeleted: () => void | Promise<void>;
};

type DialogMode = "rename" | "delete" | null;

export function ProjectCardActionsMenu({
  title,
  onOpen,
  onRenamed,
  onDeleted,
}: ProjectCardActionsMenuProps) {
  const { dict } = useDictionary();
  const labels = dict.app.list;
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [draftTitle, setDraftTitle] = useState(title);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDraftTitle(title);
  }, [title]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [menuOpen]);

  const stopCardClick = (event: SyntheticEvent) => {
    event.stopPropagation();
  };

  const closeDialog = () => {
    if (busy) return;
    setDialog(null);
    setDraftTitle(title);
  };

  const confirmRename = async () => {
    const next = draftTitle.trim();
    if (!next) return;
    setBusy(true);
    try {
      await onRenamed(next);
      setDialog(null);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await onDeleted();
      setDialog(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div
        ref={rootRef}
        className="absolute right-2 top-2 z-10"
        onClick={stopCardClick}
        onKeyDown={stopCardClick}
      >
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100 group-focus-within:opacity-100 data-[open=true]:opacity-100"
          data-open={menuOpen}
          title={labels.moreActions}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>

        {menuOpen && (
          <div
            id={menuId}
            role="menu"
            className="absolute right-0 mt-1 min-w-[9.5rem] overflow-hidden rounded-lg border border-border bg-background py-1 shadow-lg"
          >
            <MenuItem
              icon={FolderOpen}
              label={labels.openProject}
              onClick={() => {
                setMenuOpen(false);
                onOpen();
              }}
            />
            <MenuItem
              icon={Pencil}
              label={labels.renameProject}
              onClick={() => {
                setMenuOpen(false);
                setDraftTitle(title);
                setDialog("rename");
              }}
            />
            <MenuItem
              icon={Trash2}
              label={labels.deleteProject}
              destructive
              onClick={() => {
                setMenuOpen(false);
                setDialog("delete");
              }}
            />
          </div>
        )}
      </div>

      {dialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={stopCardClick}
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label={dict.app.modals.close}
            onClick={closeDialog}
          />
          <div
            role="dialog"
            aria-modal
            className="relative z-10 w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl"
            onClick={stopCardClick}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">
                {dialog === "rename" ? labels.renameTitle : labels.deleteTitle}
              </h2>
              <button
                type="button"
                onClick={closeDialog}
                disabled={busy}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {dialog === "rename" ? (
              <label className="block text-xs font-medium text-muted-foreground">
                {labels.scriptTitle}
                <input
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void confirmRename();
                  }}
                />
              </label>
            ) : (
              <p className="text-sm text-muted-foreground">
                {labels.deleteConfirm}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeDialog}
                disabled={busy}
                className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:bg-muted disabled:opacity-50"
              >
                {labels.cancel}
              </button>
              <button
                type="button"
                disabled={busy || (dialog === "rename" && !draftTitle.trim())}
                onClick={() =>
                  void (dialog === "rename" ? confirmRename() : confirmDelete())
                }
                className={
                  dialog === "delete"
                    ? "rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
                    : "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                }
              >
                {dialog === "rename" ? labels.save : labels.confirmDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function MenuItem({
  icon: Icon,
  label,
  onClick,
  destructive = false,
}: {
  icon: typeof FolderOpen;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-muted ${
        destructive ? "text-destructive" : "text-foreground"
      }`}
      onClick={onClick}
    >
      <Icon className="h-4 w-4 shrink-0 opacity-70" />
      {label}
    </button>
  );
}
