"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Trash2 } from "lucide-react";
import { PlateScreenplayEditor } from "@/components/app/editor/PlateScreenplayEditor";
import { useDictionary } from "@/i18n/dictionary-context";
import { useLoroScriptSession } from "@/hooks/use-loro-script-session";
import type { LoroScriptSyncStatus } from "@/lib/loro-sync";
import { localePath } from "@/lib/paths";
import {
  loadAppProjectScript,
  renameAppProject,
  trashAppProject,
} from "@/lib/projects";

function syncStatusLabel(
  status: LoroScriptSyncStatus,
  dict: ReturnType<typeof useDictionary>["dict"],
): string {
  switch (status) {
    case "offline":
      return dict.app.editor.syncOffline;
    case "local":
      return dict.app.editor.syncLocal;
    case "CONNECTING":
      return dict.app.editor.syncConnecting;
    case "SYNCING":
      return dict.app.editor.syncSyncing;
    case "SYNCED":
    case "IDLE":
      return dict.app.editor.syncLive;
    case "DISCONNECTED":
      return dict.app.editor.syncDisconnected;
    case "error":
      return dict.app.editor.syncError;
    default:
      return "";
  }
}

export function ScreenplayEditor({ projectId }: { projectId: string }) {
  const { dict, locale } = useDictionary();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  const {
    plateValue,
    loading,
    error,
    syncStatus,
    remoteTick,
    savePlate,
  } = useLoroScriptSession(projectId);

  useEffect(() => {
    let cancelled = false;
    void loadAppProjectScript(projectId)
      .then((project) => {
        if (!cancelled) setTitle(project.title);
      })
      .catch(() => {
        /* title optional if script session loaded */
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const persistTitle = useCallback(
    (nextTitle: string) => {
      void renameAppProject(projectId, nextTitle);
    },
    [projectId],
  );

  const handleChange = useCallback(
    (nodes: Parameters<typeof savePlate>[0]) => {
      setSaveState("saving");
      savePlate(nodes);
      setSaveState("saved");
      window.setTimeout(() => setSaveState("idle"), 1200);
    },
    [savePlate],
  );

  if (loading) {
    return <CenteredMessage>{dict.app.list.loading}</CenteredMessage>;
  }

  if (error || !plateValue) {
    return (
      <NotFoundPanel>
        <p className="text-sm text-muted-foreground">{dict.app.list.notFound}</p>
        <Link
          href={localePath(locale, "app/recents")}
          className="text-sm font-medium text-primary hover:underline"
        >
          {dict.app.shell.recents}
        </Link>
      </NotFoundPanel>
    );
  }

  const syncLabel = syncStatusLabel(syncStatus, dict);

  return (
    <div className="flex h-full flex-col bg-[#f3f4f3]">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-background px-4 py-2">
        <Link
          href={localePath(locale, "app/recents")}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {dict.app.shell.recents}
        </Link>
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            persistTitle(e.target.value);
          }}
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none"
          aria-label={dict.app.list.scriptTitle}
        />
        <span className="hidden text-xs text-muted-foreground sm:inline">
          {syncLabel}
        </span>
        <span className="min-w-[4rem] text-right text-xs text-muted-foreground tabular-nums">
          {saveState === "saving"
            ? dict.app.editor.saving
            : saveState === "saved"
              ? dict.app.editor.saved
              : ""}
        </span>
        <button
          type="button"
          onClick={() => {
            void trashAppProject(projectId).then(() => {
              router.push(localePath(locale, "app/trash"));
            });
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
          {dict.app.list.moveToTrash}
        </button>
      </header>

      <div className="flex-1 overflow-hidden p-4 md:p-6">
        <div className="mx-auto h-full max-w-[820px] overflow-hidden rounded-sm border border-border bg-white shadow-[var(--shadow-md)]">
          <PlateScreenplayEditor
            editorKey={`${projectId}-${remoteTick}`}
            initialValue={plateValue}
            placeholder={dict.app.editorPlaceholder}
            formatLabel={dict.app.editor.formatLabel}
            shortcutsHint={dict.app.editor.shortcuts}
            onChange={({ nodes }) => handleChange(nodes)}
          />
        </div>
      </div>
    </div>
  );
}

function CenteredMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

function NotFoundPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8">
      {children}
    </div>
  );
}