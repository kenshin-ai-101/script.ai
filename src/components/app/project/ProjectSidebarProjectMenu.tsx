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
  Clapperboard,
  ChevronDown,
  FileText,
  History,
  LockKeyhole,
  Minus,
  Settings,
  Trash2,
  Upload,
  Zap,
  X,
} from "lucide-react";

import { useProjectScript } from "@/components/app/project/project-script-context";
import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import { getCreditBalance, isLaperApiEnabled } from "@/lib/laper-api";
import { LORO_META } from "@/lib/laper-loro";
import { openSubscriptionUpgradeModal } from "@/lib/modals/create-project-flow";
import {
  checkoutLoroHistory,
  listLoroHistory,
  type LoroHistoryVersion,
} from "@/lib/laper-lorosync";
import {
  bindLaperApiSession,
  trashAppProject,
  updateAppProjectSettings,
  type ProjectVisibility,
} from "@/lib/projects";
import type { PaginationMode } from "@/lib/project-script-ui";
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
  const titleMenu = p.titleMenu;
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftVisibility, setDraftVisibility] =
    useState<ProjectVisibility>(visibility);
  const [draftDescription, setDraftDescription] = useState("");
  const [draftProjectType, setDraftProjectType] = useState("film");
  const [draftDuration, setDraftDuration] = useState(120);
  const [versions, setVersions] = useState<LoroHistoryVersion[]>([]);
  const [historyState, setHistoryState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [historyError, setHistoryError] = useState("");
  const [restoringVersionId, setRestoringVersionId] = useState("");
  const [busy, setBusy] = useState(false);
  const { paginationMode, setPaginationMode, projectDoc, persist } =
    useProjectScript();

  const displayTitle = title || p.scriptTitle;

  const closeDialog = () => {
    setDialog(null);
    setDraftTitle(title);
    setDraftVisibility(visibility);
    setDraftDescription(projectDoc?.getCoverMeta().projectDescription ?? "");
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
    const meta = projectDoc?.getMetaMap();
    const nextDuration = Number(meta?.get(LORO_META.PROJECT_DURATION));
    const nextType = String(meta?.get(LORO_META.PROJECT_TYPE) ?? "film");
    setDraftTitle(title);
    setDraftVisibility(visibility);
    setDraftDescription(projectDoc?.getCoverMeta().projectDescription ?? "");
    setDraftProjectType(nextType === "film" ? nextType : "film");
    setDraftDuration(
      PROJECT_DURATION_OPTIONS.includes(nextDuration) ? nextDuration : 120,
    );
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
      if (projectDoc) {
        const meta = projectDoc.getMetaMap();
        projectDoc.updateCoverMeta({
          projectTitle: nextTitle,
          projectDescription: draftDescription.trim(),
        });
        meta.set(LORO_META.PROJECT_TYPE, draftProjectType);
        meta.set(LORO_META.PROJECT_DURATION, draftDuration);
        await persist();
      }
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
                className={[
                  "relative z-10 overflow-hidden border border-border bg-background shadow-xl",
                  dialog === "settings"
                    ? "flex h-[30rem] max-h-[calc(100vh-2rem)] w-[46rem] max-w-[calc(100vw-2rem)] rounded-2xl"
                    : "w-full max-w-md rounded-xl",
                ].join(" ")}
                onPointerDown={stopEvent}
                onClick={stopEvent}
              >
                {dialog === "settings" ? (
                  <ProjectSettingsDialog
                    busy={busy}
                    closeLabel={dict.app.modals.close}
                    draftTitle={draftTitle}
                    draftDescription={draftDescription}
                    draftProjectType={draftProjectType}
                    draftDuration={draftDuration}
                    paginationMode={paginationMode}
                    onTitleChange={setDraftTitle}
                    onDescriptionChange={setDraftDescription}
                    onProjectTypeChange={setDraftProjectType}
                    onDurationChange={setDraftDuration}
                    onPaginationChange={setPaginationMode}
                    onClose={closeDialog}
                    onSubmit={() => void saveSettings()}
                  />
                ) : (
                  <>
                    <DialogHeader
                      title={dialog === "history" ? titleMenu.history : labels.deleteTitle}
                      closeLabel={dict.app.modals.close}
                      onClose={() => {
                        if (!busy) closeDialog();
                      }}
                    />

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
                        confirmDisabled={false}
                        cancelLabel={labels.cancel}
                        confirmLabel={labels.confirmDelete}
                        destructive
                        onCancel={closeDialog}
                        onConfirm={() => void deleteProject()}
                      />
                    )}
                  </>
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

type ProjectSettingsTab = "project" | "format" | "usage";

const PROJECT_DURATION_OPTIONS = Array.from({ length: 13 }, (_, index) => 80 + index * 10);
const MONTHLY_TOKEN_LIMIT = 4_000_000;

function ProjectSettingsDialog({
  busy,
  closeLabel,
  draftTitle,
  draftDescription,
  draftProjectType,
  draftDuration,
  paginationMode,
  onTitleChange,
  onDescriptionChange,
  onProjectTypeChange,
  onDurationChange,
  onPaginationChange,
  onClose,
  onSubmit,
}: {
  busy: boolean;
  closeLabel: string;
  draftTitle: string;
  draftDescription: string;
  draftProjectType: string;
  draftDuration: number;
  paginationMode: PaginationMode;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onProjectTypeChange: (value: string) => void;
  onDurationChange: (value: number) => void;
  onPaginationChange: (value: PaginationMode) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const [tab, setTab] = useState<ProjectSettingsTab>("project");
  const [typeOpen, setTypeOpen] = useState(false);
  const [durationOpen, setDurationOpen] = useState(false);
  const [formatOpen, setFormatOpen] = useState(false);

  return (
    <>
      <aside className="flex w-40 shrink-0 flex-col border-r border-border bg-muted/30">
        <h2 className="border-b border-border px-5 py-5 text-lg font-semibold tracking-[0] text-foreground">
          项目设置
        </h2>
        <nav className="space-y-1 p-3.5" aria-label="项目设置">
          <SettingsTabButton
            active={tab === "project"}
            label="项目"
            onClick={() => setTab("project")}
          />
          <SettingsTabButton
            active={tab === "format"}
            label="格式"
            onClick={() => setTab("format")}
          />
          <SettingsTabButton
            active={tab === "usage"}
            label="AI 用量"
            onClick={() => setTab("usage")}
          />
        </nav>
      </aside>

      <section className="relative flex min-w-0 flex-1 flex-col bg-background">
        <button
          type="button"
          aria-label={closeLabel}
          onClick={onClose}
          disabled={busy}
          className="absolute right-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          <X className="h-5 w-5" strokeWidth={1.9} />
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-5">
          {tab === "project" ? (
            <ProjectSettingsProjectTab
              draftTitle={draftTitle}
              draftDescription={draftDescription}
              draftProjectType={draftProjectType}
              draftDuration={draftDuration}
              typeOpen={typeOpen}
              durationOpen={durationOpen}
              onTitleChange={onTitleChange}
              onDescriptionChange={onDescriptionChange}
              onProjectTypeChange={onProjectTypeChange}
              onDurationChange={onDurationChange}
              onTypeOpenChange={(open) => {
                setTypeOpen(open);
                if (open) setDurationOpen(false);
              }}
              onDurationOpenChange={(open) => {
                setDurationOpen(open);
                if (open) setTypeOpen(false);
              }}
            />
          ) : null}
          {tab === "format" ? (
            <ProjectSettingsFormatTab
              formatOpen={formatOpen}
              paginationMode={paginationMode}
              onFormatOpenChange={setFormatOpen}
              onPaginationChange={onPaginationChange}
            />
          ) : null}
          {tab === "usage" ? (
            <ProjectSettingsUsageTab
              onUpgrade={() => {
                onClose();
                openSubscriptionUpgradeModal();
              }}
            />
          ) : null}
        </div>

        {tab === "project" ? (
          <footer className="shrink-0 border-t border-border bg-background px-5 py-4">
            <button
              type="button"
              disabled={busy || !draftTitle.trim()}
              onClick={onSubmit}
              className="h-10 rounded-xl bg-[#14543d] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#103f2f] disabled:opacity-50"
            >
              保存
            </button>
          </footer>
        ) : null}
      </section>
    </>
  );
}

function SettingsTabButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "flex h-10 w-full items-center rounded-lg px-3.5 text-left text-sm font-medium tracking-[0] transition-colors",
        active
          ? "bg-[#dce4e2] font-semibold text-[#14543d]"
          : "text-muted-foreground hover:bg-muted",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

function ProjectSettingsProjectTab({
  draftTitle,
  draftDescription,
  draftProjectType,
  draftDuration,
  typeOpen,
  durationOpen,
  onTitleChange,
  onDescriptionChange,
  onProjectTypeChange,
  onDurationChange,
  onTypeOpenChange,
  onDurationOpenChange,
}: {
  draftTitle: string;
  draftDescription: string;
  draftProjectType: string;
  draftDuration: number;
  typeOpen: boolean;
  durationOpen: boolean;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onProjectTypeChange: (value: string) => void;
  onDurationChange: (value: number) => void;
  onTypeOpenChange: (open: boolean) => void;
  onDurationOpenChange: (open: boolean) => void;
}) {
  return (
    <div className="space-y-4 pr-11">
      <SettingsCard title="基本信息">
        <SettingsRow label="项目名称">
          <input
            autoFocus
            value={draftTitle}
            onChange={(event) => onTitleChange(event.target.value)}
            className="h-11 w-full max-w-[18rem] rounded-lg border border-border bg-muted/25 px-4 text-base font-medium text-foreground outline-none transition-colors focus:border-[#14543d]/40"
          />
        </SettingsRow>
        <SettingsRow label="项目描述" stacked>
          <textarea
            value={draftDescription}
            onChange={(event) => onDescriptionChange(event.target.value)}
            placeholder="简单介绍这个项目..."
            className="min-h-24 w-full resize-none rounded-lg border border-border bg-muted/25 px-4 py-3 text-base text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-[#14543d]/40"
          />
        </SettingsRow>
      </SettingsCard>

      <SettingsCard title="剧本设置">
        <SettingsRow label="剧本类型" hint="影响格式排版与默认模板">
          <SettingsPopoverButton
            icon={<Clapperboard className="h-4 w-4" strokeWidth={1.9} />}
            label={draftProjectType === "film" ? "电影长篇" : draftProjectType}
            open={typeOpen}
            onClick={() => onTypeOpenChange(!typeOpen)}
          >
            <button
              type="button"
              onClick={() => {
                onProjectTypeChange("film");
                onTypeOpenChange(false);
              }}
              className="flex h-10 w-full items-center px-4 text-left text-sm font-medium text-foreground hover:bg-muted"
            >
              电影长篇
            </button>
            {["电视剧集", "舞台剧", "音乐剧"].map((label) => (
              <div
                key={label}
                className="flex h-10 items-center justify-between px-4 text-sm font-medium text-muted-foreground"
              >
                <span>{label}</span>
                <LockKeyhole className="h-4 w-4" strokeWidth={1.8} />
              </div>
            ))}
          </SettingsPopoverButton>
        </SettingsRow>
        <SettingsRow label="时长" hint="估计成片分钟数">
          <SettingsPopoverButton
            label={`${draftDuration} 分钟`}
            open={durationOpen}
            onClick={() => onDurationOpenChange(!durationOpen)}
            placement="top"
            wide
          >
            <div className="max-h-80 overflow-y-auto py-1">
              {PROJECT_DURATION_OPTIONS.map((duration) => (
                <button
                  key={duration}
                  type="button"
                  onClick={() => {
                    onDurationChange(duration);
                    onDurationOpenChange(false);
                  }}
                  className="block h-10 w-full px-4 text-left text-sm font-medium text-foreground hover:bg-muted"
                >
                  {duration} 分钟
                </button>
              ))}
            </div>
          </SettingsPopoverButton>
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}

function ProjectSettingsFormatTab({
  formatOpen,
  paginationMode,
  onFormatOpenChange,
  onPaginationChange,
}: {
  formatOpen: boolean;
  paginationMode: PaginationMode;
  onFormatOpenChange: (open: boolean) => void;
  onPaginationChange: (mode: PaginationMode) => void;
}) {
  const modes: {
    value: PaginationMode;
    label: string;
    icon: typeof Minus;
  }[] = [
    { value: "normal", label: "极简", icon: Minus },
    { value: "page", label: "分页", icon: FileText },
    { value: "speed", label: "性能", icon: Zap },
  ];
  const activeMode = modes.find((mode) => mode.value === paginationMode) ?? modes[0];
  const ActiveIcon = activeMode.icon;

  return (
    <div className="space-y-5 pr-11">
      <h3 className="text-xl font-semibold tracking-[0]">格式</h3>
      <SettingsCard title="编辑器">
        <SettingsRow label="呈现模式" hint="剧本编辑器的显示方式">
          <SettingsPopoverButton
            icon={<ActiveIcon className="h-4 w-4" strokeWidth={2} />}
            label={activeMode.label}
            open={formatOpen}
            onClick={() => onFormatOpenChange(!formatOpen)}
          >
            {modes.map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => {
                    onPaginationChange(mode.value);
                    onFormatOpenChange(false);
                  }}
                  className="flex h-10 w-full items-center gap-3 px-4 text-left text-sm font-medium text-foreground hover:bg-muted"
                >
                  <Icon className="h-4 w-4" strokeWidth={2} />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </SettingsPopoverButton>
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}

function SettingsCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-visible rounded-2xl border border-border bg-muted/25 pt-5 shadow-[0_2px_0_rgba(15,23,42,0.05)]">
      <h3 className="px-6 pb-5 text-lg font-semibold tracking-[0] text-foreground">
        {title}
      </h3>
      <div className="overflow-visible rounded-xl border border-border/70 bg-background">
        {children}
      </div>
    </section>
  );
}

function SettingsRow({
  label,
  hint,
  stacked = false,
  children,
}: {
  label: string;
  hint?: string;
  stacked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label
      className={[
        "relative flex gap-4 border-b border-border/80 px-6 py-5 last:border-b-0",
        stacked ? "flex-col" : "min-h-24 items-center justify-between",
      ].join(" ")}
    >
      <span className="min-w-0">
        <span className="block text-base font-semibold tracking-[0] text-foreground">
          {label}
        </span>
        {hint ? (
          <span className="mt-1 block text-sm font-medium tracking-[0] text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </span>
      {children}
    </label>
  );
}

function SettingsPopoverButton({
  icon,
  label,
  open,
  wide = false,
  placement = "bottom",
  onClick,
  children,
}: {
  icon?: React.ReactNode;
  label: string;
  open: boolean;
  wide?: boolean;
  placement?: "bottom" | "top";
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <span className="relative shrink-0">
      <button
        type="button"
        onClick={onClick}
        className={[
          "flex h-11 items-center justify-center gap-2.5 rounded-lg border border-border bg-muted/25 px-4 text-sm font-medium tracking-[0] text-foreground transition-colors hover:bg-muted",
          wide ? "min-w-[7.5rem]" : "min-w-[9.5rem]",
        ].join(" ")}
      >
        {icon}
        <span>{label}</span>
      </button>
      {open ? (
        <span
          className={[
            "absolute right-0 z-30 block min-w-[12rem] overflow-hidden rounded-xl border border-border bg-background py-1 shadow-[0_1rem_2.5rem_rgba(15,23,42,0.16)]",
            placement === "top"
              ? "bottom-[calc(100%+0.75rem)]"
              : "top-[calc(100%+0.75rem)]",
          ].join(" ")}
        >
          {children}
        </span>
      ) : null}
    </span>
  );
}

function ProjectSettingsUsageTab({ onUpgrade }: { onUpgrade: () => void }) {
  const { tokenUsed, pending } = useSettingsTokenUsage();
  const ratio = Math.min(1, tokenUsed / MONTHLY_TOKEN_LIMIT);
  const cachedInput = Math.min(tokenUsed, 2_740_000);
  const uncachedInput = Math.min(Math.max(tokenUsed - cachedInput, 0), 65_800);
  const output = Math.max(0, tokenUsed - cachedInput - uncachedInput);

  return (
    <div className="space-y-5 pr-11">
      <div>
        <h3 className="text-xl font-semibold tracking-[0]">AI 用量</h3>
        <p className="mt-1.5 text-sm font-medium text-muted-foreground">
          本月 AI 用量统计 · 实时刷新
        </p>
      </div>

      <SettingsCard title="套餐">
        <UsageRow
          title="当前套餐"
          description="Junior"
          value="4.00M tokens / 月"
        />
        <UsageRow
          title="升级套餐"
          description="解锁更高 token 配额与高级功能"
          value={
            <button
              type="button"
              onClick={onUpgrade}
              className="inline-flex h-11 items-center rounded-xl bg-gradient-to-r from-[#14543d] to-[#12a05b] px-5 text-sm font-semibold text-white"
            >
              升级到 Laper Senior
            </button>
          }
        />
      </SettingsCard>

      <SettingsCard title="本月用量">
        <div className="px-6 py-6">
          <p className="text-base font-semibold">总用量</p>
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            {pending ? "实时刷新中..." : `已用 ${Math.round(ratio * 100)}%`}
          </p>
          <div className="mt-4 flex items-end justify-between gap-5">
            <strong className="text-3xl font-semibold tracking-[0]">
              {formatSettingsTokenCount(tokenUsed)}
            </strong>
            <span className="text-base font-medium text-muted-foreground">
              / 4.00M
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-[#14543d]"
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
        </div>
        <UsageRow
          title="输入 (缓存命中)"
          description={
            <>
              命中 DeepSeek prompt cache · 单价仅
              <br />
              1/50
            </>
          }
          value={formatSettingsTokenCount(cachedInput)}
        />
        <UsageRow
          title="输入 (未命中)"
          description="首次发送 · 标准计费"
          value={formatSettingsTokenCount(uncachedInput)}
        />
        <UsageRow title="输出" value={formatSettingsTokenCount(output)} />
        <UsageRow
          title="本月估算成本"
          value={`¥${((tokenUsed / 1_000_000) * 0.06).toFixed(2)}`}
        />
        <UsageRow
          title="积分抵扣"
          description={
            <>
              当月超额消耗的积分 · 跟用量同步刷新
              <br />
              (Asia/Shanghai 自然月)
            </>
          }
          value="0"
        />
      </SettingsCard>
    </div>
  );
}

function UsageRow({
  title,
  description,
  value,
}: {
  title: string;
  description?: React.ReactNode;
  value: React.ReactNode;
}) {
  return (
    <div className="flex min-h-20 items-center justify-between gap-6 border-t border-border/80 px-6 py-4 first:border-t-0">
      <span>
        <span className="block text-base font-semibold tracking-[0]">{title}</span>
        {description ? (
          <span className="mt-1 block text-sm font-medium leading-snug text-muted-foreground">
            {description}
          </span>
        ) : null}
      </span>
      <span className="shrink-0 text-base font-semibold tracking-[0] tabular-nums">
        {value}
      </span>
    </div>
  );
}

function useSettingsTokenUsage() {
  const hydrated = useHydrated();
  const apiEnabled = isLaperApiEnabled();
  const [tokenUsed, setTokenUsed] = useState(0);

  useEffect(() => {
    if (!hydrated) return;
    if (!apiEnabled) return;

    let cancelled = false;
    void (async () => {
      try {
        await bindLaperApiSession();
        const balance = await getCreditBalance();
        if (!cancelled && typeof balance.balance === "number") {
          setTokenUsed(Math.max(0, MONTHLY_TOKEN_LIMIT - balance.balance));
        }
      } catch {
        /* Settings can still render while account usage is unavailable. */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiEnabled, hydrated]);

  return { tokenUsed, pending: !hydrated };
}

function formatSettingsTokenCount(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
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
