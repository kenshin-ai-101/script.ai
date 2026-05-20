"use client";

import { useDictionary } from "@/i18n/dictionary-context";
import type { LoroScriptSyncStatus } from "@/lib/loro-sync";

const LIVE_STATUSES = new Set<LoroScriptSyncStatus>(["SYNCED", "IDLE", "local"]);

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
};

/** Production script editor status bar (page · scene + CRDT). */
export function ScriptEditorFooter({
  page = 1,
  scene = 1,
  syncStatus,
}: ScriptEditorFooterProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const live = LIVE_STATUSES.has(syncStatus);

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
        {live ? p.crdtSynced : syncLabel(syncStatus, dict)}
      </span>
    </div>
  );
}
