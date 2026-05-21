"use client";

import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  getPublicLoroSyncUrl,
  isLoroWebSyncEnabled,
} from "@/lib/app-storage";
import type { LoroScriptSyncStatus } from "@/lib/laper-lorosync";

/** True only when env is baked in and the server has acked INIT. */
function isLiveSyncStatus(
  status: LoroScriptSyncStatus,
  syncReady: boolean,
): boolean {
  if (!isLoroWebSyncEnabled()) return false;
  return syncReady && (status === "SYNCED" || status === "IDLE");
}

function devLoroSyncHint(): string {
  const url = getPublicLoroSyncUrl();
  if (!url) {
    return "未配置 NEXT_PUBLIC_LORO_SYNC_URL（见 .env.local，改后需重启 npm run dev）";
  }
  return `lorosync 未连接（另开终端运行 npm run dev:lorosync，地址 ${url}）`;
}

function footerSyncText(
  status: LoroScriptSyncStatus,
  syncReady: boolean,
  dict: ReturnType<typeof useDictionary>["dict"],
  hydrated: boolean,
): string {
  const p = dict.app.project;
  if (!hydrated) {
    return dict.app.list.loading;
  }
  if (isLiveSyncStatus(status, syncReady)) return p.crdtSynced;
  if (!isLoroWebSyncEnabled()) {
    return process.env.NODE_ENV === "production"
      ? dict.app.editor.syncLocal
      : `${dict.app.editor.syncLocal} · ${devLoroSyncHint()}`;
  }
  return syncLabel(status, dict);
}

function syncLabel(
  status: LoroScriptSyncStatus,
  dict: ReturnType<typeof useDictionary>["dict"],
) {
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

type ScriptEditorFooterProps = {
  page?: number;
  scene?: number;
  syncStatus: LoroScriptSyncStatus;
  /** Server INIT acked — required for "CRDT synced" label. */
  syncReady?: boolean;
};

/** Production script editor status bar (page · scene + CRDT). */
export function ScriptEditorFooter({
  page = 1,
  scene = 1,
  syncStatus,
  syncReady = false,
}: ScriptEditorFooterProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const hydrated = useHydrated();
  const live = hydrated && isLiveSyncStatus(syncStatus, syncReady);

  return (
    <div className="flex shrink-0 items-center justify-between border-t border-border/50 bg-accent/80 px-4 py-2 text-xs text-muted-foreground md:px-6 md:text-sm">
      <span>{p.pageScene.replace("{page}", String(page)).replace("{scene}", String(scene))}</span>
      <span className="flex items-center gap-2">
        <span
          className={[
            "h-2 w-2 rounded-full",
            live ? "bg-primary" : "bg-muted-foreground/40",
          ].join(" ")}
          aria-hidden
        />
        {footerSyncText(syncStatus, syncReady, dict, hydrated)}
      </span>
    </div>
  );
}
