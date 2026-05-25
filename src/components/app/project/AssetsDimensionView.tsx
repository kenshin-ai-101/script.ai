"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { List, Sparkles, Wand2 } from "lucide-react";

import { DesignTaskCard } from "@/components/app/design/DesignTaskCard";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { ProjectSegmentedControl } from "@/components/app/project/ProjectSegmentedControl";
import { ProximityDotGrid } from "@/components/ui/ProximityDotGrid";
import { PROJECT_ASSETS_DOT_GRID } from "@/lib/project-dot-grid";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  deleteDesignTask,
  isLaperApiEnabled,
  listDesignTasks,
  retryDesignTask,
  type DesignTask,
} from "@/lib/laper-api";
import { bindLaperApiSession } from "@/lib/projects";

type AssetsViewMode = "generate" | "tasks";

/** Production assets canvas — dot grid workspace + generate/tasks modes. */
export function AssetsDimensionView() {
  const { dict } = useDictionary();
  const a = dict.app.project.assets;
  const d = dict.app.design;
  const [viewMode, setViewMode] = useState<AssetsViewMode>("generate");
  const [items, setItems] = useState<DesignTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isLaperApiEnabled()) {
      setLoading(false);
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await bindLaperApiSession();
      const data = await listDesignTasks({ page_size: 48 });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : d.loadError);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [d.loadError]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const viewOptions = [
    { value: "generate" as const, label: a.generate },
    { value: "tasks" as const, label: a.tasks },
  ];

  const statusLabel = (status?: string) => {
    if (!status) return d.typeOther;
    const key = `status_${status}` as keyof typeof d;
    return (d[key] as string | undefined) ?? status;
  };

  const typeLabel = (task: DesignTask) =>
    d.filters[(task.type as keyof typeof d.filters) ?? "all"] ??
    task.type ??
    d.typeOther;

  const trackingRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ProjectPanelToolbar
        title={
          <span className="inline-flex items-center gap-2">
            {dict.app.project.dimensions.assets}
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground">
              {items.length}
            </span>
          </span>
        }
        center={
          <ProjectSegmentedControl
            value={viewMode}
            options={viewOptions}
            onChange={setViewMode}
            ariaLabel={a.viewModeLabel}
          />
        }
        actions={
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1a4a35] px-3 text-xs font-medium text-white transition-colors hover:brightness-110"
            title={a.tidy}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {a.tidy}
          </button>
        }
      />

      <div
        ref={trackingRef}
        className="relative min-h-0 flex-1 overflow-hidden"
      >
        {viewMode === "generate" ? (
          <ProximityDotGrid
            trackingRef={trackingRef}
            className="absolute inset-0 z-0"
            style={{ backgroundColor: "hsl(var(--background))" }}
            {...PROJECT_ASSETS_DOT_GRID}
          />
        ) : (
          <div className="absolute inset-0 overflow-y-auto p-4">
            {!isLaperApiEnabled() ? (
              <p className="text-sm text-muted-foreground">{d.apiRequired}</p>
            ) : loading ? (
              <p className="text-sm text-muted-foreground">
                {dict.app.list.loading}
              </p>
            ) : error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : items.length === 0 ? (
              <div className="flex h-full min-h-[40vh] flex-col items-center justify-center gap-2 text-center">
                <List className="h-8 w-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">{a.tasksEmpty}</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((task) => (
                  <DesignTaskCard
                    key={task.id}
                    task={task}
                    untitled={d.untitled}
                    noPreview={d.noPreview}
                    typeLabel={typeLabel(task)}
                    statusLabel={statusLabel(task.status)}
                    retryLabel={d.retry}
                    deleteLabel={d.delete}
                    onRetry={() => void retryDesignTask(task.id).then(refresh)}
                    onDelete={() => void deleteDesignTask(task.id).then(refresh)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {viewMode === "generate" ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8">
            <div className="max-w-sm text-center">
              <Wand2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">{a.canvasHint}</p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
