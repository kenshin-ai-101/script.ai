"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  History,
  Settings,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import {
  checkoutLoroHistory,
  listLoroHistory,
  type LoroHistoryVersion,
} from "@/lib/laper-lorosync";
import {
  trashAppProject,
  updateAppProjectSettings,
  type ProjectVisibility,
} from "@/lib/projects";
import { localePath } from "@/lib/paths";

type ProjectSidebarProjectMenuProps = {
  projectId: string;
  title: string;
  visibility: ProjectVisibility;
  onProjectUpdated: (patch: {
    title: string;
    visibility: ProjectVisibility;
  }) => void;
};

type DialogMode = "settings" | "history" | "delete" | null;

/** Project title dropdown used by the production workspace sidebar. */
export function ProjectSidebarProjectMenu({
  projectId,
  title,
  visibility,
  onProjectUpdated,
}: ProjectSidebarProjectMenuProps) {
  const { dict, locale } = useDictionary();
  const router = useRouter();
  const p = dict.app.project;
  const labels = dict.app.list;
  const settings = labels.projectSettings;
  const titleMenu = p.titleMenu;
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftVisibility, setDraftVisibility] =
    useState<ProjectVisibility>(visibility);
  const [versions, setVersions] = useState<LoroHistoryVersion[]>([]);
  const [historyState, setHistoryState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [historyError, setHistoryError] = useState("");
  const [restoringVersionId, setRestoringVersionId] = useState("");
  const [busy, setBusy] = useState(false);

  const displayTitle = title || p.scriptTitle;

  const closeDialog = () => {
    setDialog(null);
    setDraftTitle(title);
    setDraftVisibility(visibility);
    setHistoryError("");
    setRestoringVersionId("");
  };

  useEffect(() => {
    if (!menuOpen && !dialog) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (dialogRef.current?.contains(target)) return;
      if (rootRef.current?.contains(target)) return;
      setMenuOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (busy) return;
      if (dialog) {
        closeDialog();
        return;
      }
      setMenuOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  });

  const stopEvent = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const openDialog = (nextDialog: Exclude<DialogMode, null>) => {
    setMenuOpen(false);
    setDialog(nextDialog);
  };

  const openSettings = () => {
    setDraftTitle(title);
    setDraftVisibility(visibility);
    openDialog("settings");
  };

  const openHistory = () => {
    openDialog("history");
    setHistoryState("loading");
    setHistoryError("");
    void listLoroHistory(projectId)
      .then((nextVersions) => {
        setVersions(nextVersions);
        setHistoryState("ready");
      })
      .catch((error) => {
        setVersions([]);
        setHistoryState("error");
        setHistoryError(
          error instanceof Error ? error.message : titleMenu.historyLoadError,
        );
      });
  };

  const saveSettings = async () => {
    const nextTitle = draftTitle.trim();
    if (!nextTitle) return;
    setBusy(true);
    try {
      const patch = { title: nextTitle, visibility: draftVisibility };
      await updateAppProjectSettings(projectId, patch);
      onProjectUpdated(patch);
      setDialog(null);
    } finally {
      setBusy(false);
    }
  };

  const publishProject = async () => {
    setMenuOpen(false);
    setBusy(true);
    try {
      const patch = { title: displayTitle, visibility: "public" as const };
      await updateAppProjectSettings(projectId, patch);
      onProjectUpdated(patch);
    } finally {
      setBusy(false);
    }
  };

  const deleteProject = async () => {
    setBusy(true);
    try {
      await trashAppProject(projectId);
      setDialog(null);
      router.push(localePath(locale, "app/recents"));
    } finally {
      setBusy(false);
    }
  };

  const restoreHistory = async (versionId: string) => {
    setRestoringVersionId(versionId);
    try {
      await checkoutLoroHistory(projectId, versionId);
      router.refresh();
      setDialog(null);
    } finally {
      setRestoringVersionId("");
    }
  };

  const menu = menuOpen ? (
    <div
      id={menuId}
      role="menu"
      className="absolute left-0 top-full z-30 mt-1 w-[12.5rem] overflow-hidden rounded-xl border border-border bg-background p-1 shadow-lg"
      onPointerDown={stopEvent}
      onClick={stopEvent}
    >
      <TitleMenuItem
        icon={Settings}
        label={titleMenu.settings}
        onClick={openSettings}
      />
      <TitleMenuItem
        icon={History}
        label={titleMenu.history}
        onClick={openHistory}
      />
      <TitleMenuItem
        icon={Upload}
        label={titleMenu.publish}
        onClick={() => void publishProject()}
        disabled={busy || visibility === "public"}
      />
      <div className="my-1 h-px bg-border/70" />
      <TitleMenuItem
        icon={Trash2}
        label={titleMenu.delete}
        onClick={() => openDialog("delete")}
        destructive
      />
    </div>
  ) : null;

  return (
    <>
      <div ref={rootRef} className="relative min-w-0 flex-1">
        <button
          type="button"
          aria-haspopup="menu"
          aria-controls={menuId}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="flex min-w-0 w-full items-center gap-1 rounded-lg bg-sidebar-accent/70 px-2 py-1.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-sidebar-accent"
          title={displayTitle}
        >
          <span className="min-w-0 flex-1 truncate">{displayTitle}</span>
          <ChevronDown
            className={[
              "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
              menuOpen ? "rotate-180" : "",
            ].join(" ")}
            strokeWidth={1.75}
          />
        </button>
        {menu}
      </div>

      {dialog && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              onPointerDown={stopEvent}
              onClick={stopEvent}
            >
              <button
                type="button"
                className="absolute inset-0 bg-black/35"
                aria-label={dict.app.modals.close}
                onClick={() => {
                  if (!busy) closeDialog();
                }}
              />
              <div
                ref={dialogRef}
                role="dialog"
                aria-modal
                className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border border-border bg-background shadow-xl"
                onPointerDown={stopEvent}
                onClick={stopEvent}
              >
                <DialogHeader
                  title={
                    dialog === "settings"
                      ? settings.title
                      : dialog === "history"
                        ? titleMenu.history
                        : labels.deleteTitle
                  }
                  description={
                    dialog === "settings" ? settings.description : undefined
                  }
                  closeLabel={dict.app.modals.close}
                  onClose={() => {
                    if (!busy) closeDialog();
                  }}
                />

                {dialog === "settings" ? (
                  <SettingsBody
                    draftTitle={draftTitle}
                    draftVisibility={draftVisibility}
                    labels={labels}
                    onTitleChange={setDraftTitle}
                    onVisibilityChange={setDraftVisibility}
                    onSubmit={() => void saveSettings()}
                  />
                ) : null}

                {dialog === "history" ? (
                  <HistoryBody
                    state={historyState}
                    error={historyError}
                    versions={versions}
                    labels={{
                      loading: labels.loading,
                      empty: titleMenu.historyEmpty,
                      restore: titleMenu.restoreVersion,
                    }}
                    restoringVersionId={restoringVersionId}
                    onRestore={(versionId) => void restoreHistory(versionId)}
                  />
                ) : null}

                {dialog === "delete" ? (
                  <p className="px-6 py-5 text-sm text-muted-foreground">
                    {labels.deleteConfirm}
                  </p>
                ) : null}

                {dialog === "history" ? null : (
                  <DialogActions
                    busy={busy}
                    confirmDisabled={
                      dialog === "settings" && !draftTitle.trim()
                    }
                    cancelLabel={labels.cancel}
                    confirmLabel={
                      dialog === "settings"
                        ? settings.confirm
                        : labels.confirmDelete
                    }
                    destructive={dialog === "delete"}
                    onCancel={closeDialog}
                    onConfirm={() =>
                      void (dialog === "settings"
                        ? saveSettings()
                        : deleteProject())
                    }
                  />
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function TitleMenuItem({
  icon: Icon,
  label,
  onClick,
  destructive = false,
  disabled = false,
}: {
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  onClick: () => void;
  destructive?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={[
        "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors disabled:cursor-default disabled:opacity-45",
        destructive
          ? "text-destructive hover:bg-destructive/10"
          : "text-foreground hover:bg-muted",
      ].join(" ")}
    >
      <Icon className="h-4 w-4 shrink-0 opacity-70" strokeWidth={1.75} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </button>
  );
}

function DialogHeader({
  title,
  description,
  closeLabel,
  onClose,
}: {
  title: string;
  description?: string;
  closeLabel: string;
  onClose: () => void;
}) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onClose}
        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="h-5 w-5" />
      </button>
    </header>
  );
}

function SettingsBody({
  draftTitle,
  draftVisibility,
  labels,
  onTitleChange,
  onVisibilityChange,
  onSubmit,
}: {
  draftTitle: string;
  draftVisibility: ProjectVisibility;
  labels: ReturnType<typeof useDictionary>["dict"]["app"]["list"];
  onTitleChange: (value: string) => void;
  onVisibilityChange: (value: ProjectVisibility) => void;
  onSubmit: () => void;
}) {
  const settings = labels.projectSettings;

  return (
    <div className="space-y-5 px-6 py-5">
      <label className="block text-xs font-medium text-muted-foreground">
        {labels.scriptTitle}
        <input
          autoFocus
          value={draftTitle}
          onChange={(event) => onTitleChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") onSubmit();
          }}
          className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
        />
      </label>
      <fieldset>
        <legend className="text-xs font-medium text-muted-foreground">
          {settings.visibilityLabel}
        </legend>
        <div className="mt-2 space-y-2">
          <VisibilityOption
            value="private"
            checked={draftVisibility === "private"}
            label={settings.visibilityPrivate}
            hint={settings.visibilityPrivateHint}
            onSelect={onVisibilityChange}
          />
          <VisibilityOption
            value="public"
            checked={draftVisibility === "public"}
            label={settings.visibilityPublic}
            hint={settings.visibilityPublicHint}
            onSelect={onVisibilityChange}
          />
        </div>
      </fieldset>
    </div>
  );
}

function VisibilityOption({
  value,
  checked,
  label,
  hint,
  onSelect,
}: {
  value: ProjectVisibility;
  checked: boolean;
  label: string;
  hint: string;
  onSelect: (value: ProjectVisibility) => void;
}) {
  return (
    <label
      className={[
        "flex cursor-pointer gap-3 rounded-lg border px-3 py-2.5 transition-colors",
        checked
          ? "border-primary bg-primary/5"
          : "border-border hover:border-muted-foreground/30",
      ].join(" ")}
    >
      <input
        type="radio"
        name="sidebar-project-visibility"
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="mt-1"
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </label>
  );
}

function HistoryBody({
  state,
  error,
  versions,
  labels,
  restoringVersionId,
  onRestore,
}: {
  state: "idle" | "loading" | "ready" | "error";
  error: string;
  versions: LoroHistoryVersion[];
  labels: { loading: string; empty: string; restore: string };
  restoringVersionId: string;
  onRestore: (versionId: string) => void;
}) {
  return (
    <div className="max-h-[28rem] overflow-y-auto px-6 py-5">
      {state === "loading" || state === "idle" ? (
        <p className="text-sm text-muted-foreground">{labels.loading}</p>
      ) : null}
      {state === "error" ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : null}
      {state === "ready" && versions.length === 0 ? (
        <p className="text-sm text-muted-foreground">{labels.empty}</p>
      ) : null}
      {state === "ready" && versions.length > 0 ? (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
          {versions.map((version) => (
            <li key={version.version_id} className="flex items-center gap-3 px-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {version.name || version.version_id}
                </span>
                {version.created_at ? (
                  <span className="block text-xs text-muted-foreground">
                    {new Date(version.created_at).toLocaleString()}
                  </span>
                ) : null}
              </span>
              <button
                type="button"
                disabled={restoringVersionId === version.version_id}
                onClick={() => onRestore(version.version_id)}
                className="shrink-0 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
              >
                {labels.restore}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function DialogActions({
  busy,
  confirmDisabled,
  cancelLabel,
  confirmLabel,
  destructive,
  onCancel,
  onConfirm,
}: {
  busy: boolean;
  confirmDisabled: boolean;
  cancelLabel: string;
  confirmLabel: string;
  destructive: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <footer className="flex justify-end gap-2 border-t border-border px-6 py-4">
      <button
        type="button"
        onClick={onCancel}
        disabled={busy}
        className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:bg-muted disabled:opacity-50"
      >
        {cancelLabel}
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={busy || confirmDisabled}
        className={[
          "rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50",
          destructive
            ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
            : "bg-primary text-primary-foreground hover:bg-primary/90",
        ].join(" ")}
      >
        {confirmLabel}
      </button>
    </footer>
  );
}
