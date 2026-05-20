"use client";

import { ImageIcon, RefreshCw, Trash2 } from "lucide-react";

import type { DesignTask } from "@/lib/laper-api/ai";

type DesignTaskCardProps = {
  task: DesignTask;
  untitled: string;
  noPreview: string;
  typeLabel: string;
  statusLabel: string;
  retryLabel: string;
  deleteLabel: string;
  onRetry: () => void;
  onDelete: () => void;
};

/** Production Kr-style design task card (rounded-3xl, shadow, hover scale). */
export function DesignTaskCard({
  task,
  untitled,
  noPreview,
  typeLabel,
  statusLabel,
  retryLabel,
  deleteLabel,
  onRetry,
  onDelete,
}: DesignTaskCardProps) {
  return (
    <article className="group w-full transition-transform hover:scale-[1.02] active:scale-[0.98]">
      <div
        className="overflow-hidden rounded-3xl border border-border/60 bg-card"
        style={{ boxShadow: "var(--shadow-md)" }}
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-muted">
          {task.preview_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={task.preview_url}
              alt={task.title ?? untitled}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <ImageIcon className="h-9 w-9 opacity-35" />
              <span className="text-xs">{noPreview}</span>
            </div>
          )}
          <span className="absolute left-3 top-3 rounded-full border border-border/50 bg-background/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-foreground backdrop-blur-sm">
            {statusLabel}
          </span>
        </div>
        <div className="flex items-start justify-between gap-2 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {task.title?.trim() || untitled}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">{typeLabel}</p>
          </div>
          <div className="flex shrink-0 gap-0.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
            <button
              type="button"
              title={retryLabel}
              onClick={onRetry}
              className="rounded-full p-2 text-muted-foreground hover:bg-muted"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title={deleteLabel}
              onClick={onDelete}
              className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
