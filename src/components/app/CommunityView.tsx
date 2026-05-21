"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Heart, MessageCircle } from "lucide-react";
import { MainPageLayout } from "@/components/app/MainPageLayout";
import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  copyCommunityProject,
  likeCommunityProject,
  listCommunityProjects,
  unlikeCommunityProject,
  type CommunitySort,
} from "@/lib/laper-api/community";
import { isLaperApiEnabled, type LaperProject } from "@/lib/laper-api";
import { bindLaperApiSession } from "@/lib/projects";

export function CommunityView() {
  const { dict } = useDictionary();
  const c = dict.app.community;
  const hydrated = useHydrated();
  const apiEnabled = isLaperApiEnabled();
  const [sort, setSort] = useState<CommunitySort>("hot");
  const [items, setItems] = useState<LaperProject[]>([]);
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
      const data = await listCommunityProjects({ sort, page_size: 24 });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : c.loadError);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [sort, c.loadError]);

  useEffect(() => {
    if (!hydrated) return;
    void refresh();
  }, [hydrated, refresh]);

  if (!hydrated) {
    return (
      <MainPageLayout title={dict.app.shell.community}>
        <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
      </MainPageLayout>
    );
  }

  if (!apiEnabled) {
    return (
      <MainPageLayout title={dict.app.shell.community}>
        <p className="text-sm text-muted-foreground">{c.apiRequired}</p>
      </MainPageLayout>
    );
  }

  return (
    <MainPageLayout title={dict.app.shell.community}>
      <div className="mb-6 flex gap-2">
        {(["hot", "latest"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setSort(tab)}
            className={
              sort === tab
                ? "rounded-full bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground"
                : "rounded-full border border-border px-4 py-1.5 text-sm text-muted-foreground hover:bg-muted"
            }
          >
            {tab === "hot" ? c.tabHot : c.tabLatest}
          </button>
        ))}
      </div>

      {error && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{c.empty}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((project) => (
            <CommunityCard
              key={project.id}
              project={project}
              labels={c}
              onChanged={refresh}
            />
          ))}
        </div>
      )}
    </MainPageLayout>
  );
}

function CommunityCard({
  project,
  labels,
  onChanged,
}: {
  project: LaperProject;
  labels: (typeof import("@/messages/en.json"))["app"]["community"];
  onChanged: () => void;
}) {
  const [liked, setLiked] = useState(false);

  return (
    <article className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
      <h2 className="line-clamp-2 text-sm font-semibold text-foreground">
        {project.title}
      </h2>
      <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-muted-foreground">
        {project.description?.trim() || "—"}
      </p>
      <p className="mt-2 text-[11px] text-muted-foreground">
        {project.author ?? labels.anonymous}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            void (liked ? unlikeCommunityProject : likeCommunityProject)(project.id).then(
              () => {
                setLiked((v) => !v);
                onChanged();
              },
            );
          }}
          className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs hover:bg-muted"
        >
          <Heart className={`h-3.5 w-3.5 ${liked ? "fill-primary text-primary" : ""}`} />
          {labels.like}
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs hover:bg-muted"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          {labels.comment}
        </button>
        <button
          type="button"
          onClick={() => {
            void copyCommunityProject(project.id).then(onChanged);
          }}
          className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs hover:bg-muted"
        >
          <Copy className="h-3.5 w-3.5" />
          {labels.copy}
        </button>
      </div>
    </article>
  );
}
