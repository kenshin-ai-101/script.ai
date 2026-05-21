"use client";

import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import type { ScriptMetrics } from "@/lib/laper-loro/script-metrics";

type WritingStatsModalProps = {
  open: boolean;
  onClose: () => void;
  metrics: ScriptMetrics;
};

/** Production writing stats dialog (totals + top characters by dialogue). */
export function WritingStatsModal({
  open,
  onClose,
  metrics,
}: WritingStatsModalProps) {
  const { dict } = useDictionary();
  const s = dict.app.project.stats;

  if (!open || typeof document === "undefined") return null;

  const topCharacters = Object.entries(
    metrics.sceneMetrics.reduce<Record<string, number>>((acc, scene) => {
      for (const [id, count] of Object.entries(scene.characterDialogues)) {
        acc[id] = (acc[id] ?? 0) + count;
      }
      return acc;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal
      aria-labelledby="writing-stats-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="writing-stats-title" className="text-lg font-medium text-foreground">
            {s.modalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={s.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <Stat label={s.scenes} value={String(metrics.totals.totalScenes)} />
          <Stat label={s.pages} value={String(metrics.totals.totalPages)} />
          <Stat label={s.dialogues} value={String(metrics.totals.totalDialogues)} />
          <Stat
            label={s.characters}
            value={String(metrics.totals.totalCharacters)}
          />
          <Stat label={s.lines} value={String(metrics.totals.totalLines)} />
          <Stat label={s.eighths} value={String(metrics.totals.totalEighths)} />
        </dl>

        {topCharacters.length > 0 ? (
          <div className="mt-6">
            <h3 className="mb-2 text-sm font-medium text-foreground">
              {s.topCharacters}
            </h3>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {topCharacters.map(([id, count]) => (
                <li key={id} className="flex justify-between gap-2">
                  <span className="truncate font-mono text-xs">{id}</span>
                  <span>{s.dialogueCount.replace("{count}", String(count))}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-base font-medium tabular-nums text-foreground">{value}</dd>
    </div>
  );
}
