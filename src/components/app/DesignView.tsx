"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

import { DesignTaskCard } from "@/components/app/design/DesignTaskCard";
import { MainPageLayout } from "@/components/app/MainPageLayout";
import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  deleteDesignTask,
  listDesignTasks,
  retryDesignTask,
  type DesignTask,
} from "@/lib/laper-api/ai";
import { isLaperApiEnabled } from "@/lib/laper-api";
import { bindLaperApiSession } from "@/lib/projects";

const FILTERS = [
  "all",
  "poster",
  "storyboard",
  "character",
  "cover",
  "location",
] as const;

type Filter = (typeof FILTERS)[number];

export function DesignView() {
  const { dict } = useDictionary();
  const d = dict.app.design;
  const hydrated = useHydrated();
  const apiEnabled = isLaperApiEnabled();
  const [filter, setFilter] = useState<Filter>("all");
  const [items, setItems] = useState<DesignTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isLaperApiEnabled()) {
      setLoading(false);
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
    if (!hydrated) return;
    void refresh();
  }, [hydrated, refresh]);

  const filtered =
    filter === "all"
      ? items
      : items.filter((t) => (t.type ?? "").toLowerCase() === filter);

  const statusLabel = (status?: string) => {
    if (!status) return d.typeOther;
    const key = `status_${status}` as keyof typeof d;
    return (d[key] as string | undefined) ?? status;
  };

  const typeLabel = (task: DesignTask) =>
    d.filters[(task.type as Filter) ?? "all"] ?? task.type ?? d.typeOther;

  if (!hydrated) {
    return (
      <MainPageLayout title={dict.app.shell.design}>
        <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
      </MainPageLayout>
    );
  }

  return (
    <MainPageLayout title={dict.app.shell.design}>
      {!apiEnabled ? (
        <p className="text-sm text-muted-foreground">{d.apiRequired}</p>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={[
                    "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    filter === id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                  ].join(" ")}
                >
                  {d.filters[id]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs text-muted-foreground hover:bg-muted"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {d.refresh}
            </button>
          </div>

          <p className="mb-8 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {d.description}
          </p>

          {error && (
            <p className="mb-4 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          {loading ? (
            <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">{d.empty}</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((task) => (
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
        </>
      )}
    </MainPageLayout>
  );
}
