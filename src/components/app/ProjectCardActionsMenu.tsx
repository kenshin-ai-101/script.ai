"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { FolderOpen, MoreHorizontal, Pencil, Trash2, X } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import type { ProjectSettingsPatch, ProjectVisibility } from "@/lib/projects";

export type ProjectCardActionsMenuHandle = {
  openFromContextMenu: (event: React.MouseEvent) => void;
};

type ProjectCardActionsMenuProps = {
  title: string;
  visibility: ProjectVisibility;
  onOpen: () => void;
  onSettingsSaved: (patch: ProjectSettingsPatch) => void | Promise<void>;
  onDeleted: () => void | Promise<void>;
};

type DialogMode = "settings" | "delete" | null;
type MenuAnchor =
  | { kind: "corner" }
  | { kind: "pointer"; x: number; y: number };

export const ProjectCardActionsMenu = forwardRef<
  ProjectCardActionsMenuHandle,
  ProjectCardActionsMenuProps
>(function ProjectCardActionsMenu(
  { title, visibility, onOpen, onSettingsSaved, onDeleted },
  ref,
) {
  const { dict } = useDictionary();
  const labels = dict.app.list;
  const settings = labels.projectSettings;
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [anchor, setAnchor] = useState<MenuAnchor>({ kind: "corner" });
  const [menuPosition, setMenuPosition] = useState({ left: 0, top: 0 });
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftVisibility, setDraftVisibility] =
    useState<ProjectVisibility>(visibility);
  const [busy, setBusy] = useState(false);

  useImperativeHandle(ref, () => ({
    openFromContextMenu(event) {
      event.preventDefault();
      event.stopPropagation();
      setMenuPosition({ left: event.clientX, top: event.clientY });
      setAnchor({ kind: "pointer", x: event.clientX, y: event.clientY });
      setMenuOpen(true);
    },
  }));

  const closeDialog = useCallback(() => {
    setDialog(null);
    setDraftTitle(title);
    setDraftVisibility(visibility);
  }, [title, visibility]);

  useEffect(() => {
    setDraftTitle(title);
    setDraftVisibility(visibility);
  }, [title, visibility]);

  useLayoutEffect(() => {
    if (!menuOpen || anchor.kind !== "pointer" || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const margin = 8;
    const left = Math.min(
      anchor.x,
      window.innerWidth - rect.width - margin,
    );
    const top = Math.min(
      anchor.y,
      window.innerHeight - rect.height - margin,
    );
    setMenuPosition({
      left: Math.max(margin, left),
      top: Math.max(margin, top),
    });
  }, [menuOpen, anchor]);

  useEffect(() => {
    if (!menuOpen && !dialog) return;
    const onPointerDownCapture = (event: PointerEvent) => {
      const target = event.target as Node;
      if (dialogRef.current?.contains(target)) return;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      if (menuOpen) {
        setMenuOpen(false);
        event.preventDefault();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (dialog) {
        if (!busy) closeDialog();
        return;
      }
      setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDownCapture, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDownCapture, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen, dialog, busy, closeDialog]);

  const stopCardClick = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const runMenuAction = (
    event: React.MouseEvent,
    action: () => void,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setMenuOpen(false);
    action();
  };

  const openFromButton = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setAnchor({ kind: "corner" });
    setMenuOpen((open) => !open);
  };

  const openSettingsDialog = () => {
    setDraftTitle(title);
    setDraftVisibility(visibility);
    setDialog("settings");
  };

  const confirmSettings = async () => {
    const nextTitle = draftTitle.trim();
    if (!nextTitle) return;
    setBusy(true);
    try {
      await onSettingsSaved({
        title: nextTitle,
        visibility: draftVisibility,
      });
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

  const menuPanelClassName =
    "min-w-[9.5rem] overflow-hidden rounded-lg border border-border bg-background py-1 shadow-lg";

  const menuPanel = menuOpen ? (
    <div
      ref={menuRef}
      id={menuId}
      role="menu"
      className={
        anchor.kind === "corner"
          ? `absolute right-0 top-full z-20 mt-1 ${menuPanelClassName}`
          : `fixed z-[60] ${menuPanelClassName}`
      }
      style={
        anchor.kind === "pointer"
          ? { left: menuPosition.left, top: menuPosition.top }
          : undefined
      }
      onPointerDown={stopCardClick}
      onClick={stopCardClick}
    >
      <MenuItem
        icon={FolderOpen}
        label={labels.openProject}
        onClick={(event) => runMenuAction(event, onOpen)}
      />
      <MenuItem
        icon={Pencil}
        label={labels.renameProject}
        onClick={(event) => runMenuAction(event, openSettingsDialog)}
      />
      <MenuItem
        icon={Trash2}
        label={labels.deleteProject}
        destructive
        onClick={(event) =>
          runMenuAction(event, () => {
            setDialog("delete");
          })
        }
      />
    </div>
  ) : null;

  const dialogLayer =
    dialog && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onPointerDown={stopCardClick}
            onClick={stopCardClick}
          >
            <button
              type="button"
              className="absolute inset-0 bg-black/40"
              aria-label={dict.app.modals.close}
              onClick={() => {
                if (!busy) closeDialog();
              }}
            />
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal
              className="relative z-10 w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl"
              onPointerDown={stopCardClick}
              onClick={stopCardClick}
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {dialog === "settings"
                      ? settings.title
                      : labels.deleteTitle}
                  </h2>
                  {dialog === "settings" ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {settings.description}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!busy) closeDialog();
                  }}
                  disabled={busy}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {dialog === "settings" ? (
                <div className="space-y-5">
                  <label className="block text-xs font-medium text-muted-foreground">
                    {labels.scriptTitle}
                    <input
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void confirmSettings();
                      }}
                    />
                  </label>

                  <fieldset>
                    <legend className="text-xs font-medium text-muted-foreground">
                      {settings.visibilityLabel}
                    </legend>
                    <div className="mt-2 space-y-2">
                      <VisibilityOption
                        name="project-visibility"
                        value="private"
                        checked={draftVisibility === "private"}
                        label={settings.visibilityPrivate}
                        hint={settings.visibilityPrivateHint}
                        onSelect={() => setDraftVisibility("private")}
                      />
                      <VisibilityOption
                        name="project-visibility"
                        value="public"
                        checked={draftVisibility === "public"}
                        label={settings.visibilityPublic}
                        hint={settings.visibilityPublicHint}
                        onSelect={() => setDraftVisibility("public")}
                      />
                    </div>
                  </fieldset>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {labels.deleteConfirm}
                </p>
              )}

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!busy) closeDialog();
                  }}
                  disabled={busy}
                  className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:bg-muted disabled:opacity-50"
                >
                  {labels.cancel}
                </button>
                <button
                  type="button"
                  disabled={
                    busy ||
                    (dialog === "settings" && !draftTitle.trim())
                  }
                  onClick={(event) => {
                    event.stopPropagation();
                    void (dialog === "settings"
                      ? confirmSettings()
                      : confirmDelete());
                  }}
                  className={
                    dialog === "delete"
                      ? "rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
                      : "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                  }
                >
                  {dialog === "settings"
                    ? settings.confirm
                    : labels.confirmDelete}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div
        ref={rootRef}
        className="absolute right-2 top-2 z-10"
        onClick={stopCardClick}
        onKeyDown={stopCardClick}
        onContextMenu={stopCardClick}
        onPointerDown={stopCardClick}
      >
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100 group-focus-within:opacity-100 data-[open=true]:opacity-100"
          data-open={menuOpen}
          title={labels.moreActions}
          onClick={openFromButton}
          onPointerDown={stopCardClick}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>

        {anchor.kind === "corner" ? menuPanel : null}
      </div>

      {anchor.kind === "pointer" && menuPanel
        ? createPortal(menuPanel, document.body)
        : null}

      {dialogLayer}
    </>
  );
});

ProjectCardActionsMenu.displayName = "ProjectCardActionsMenu";

function MenuItem({
  icon: Icon,
  label,
  onClick,
  destructive = false,
}: {
  icon: typeof FolderOpen;
  label: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-muted ${
        destructive ? "text-destructive" : "text-foreground"
      }`}
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onClick={onClick}
    >
      <Icon className="h-4 w-4 shrink-0 opacity-70" />
      {label}
    </button>
  );
}

function VisibilityOption({
  name,
  value,
  checked,
  label,
  hint,
  onSelect,
}: {
  name: string;
  value: ProjectVisibility;
  checked: boolean;
  label: string;
  hint: string;
  onSelect: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
        checked
          ? "border-primary bg-primary/5"
          : "border-border hover:border-muted-foreground/30"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="mt-1"
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </label>
  );
}
