"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { AddProjectCard } from "@/components/app/AddProjectCard";
import { ImportProjectCard } from "@/components/app/ImportProjectCard";
import { MainPageLayout } from "@/components/app/MainPageLayout";
import { ProjectCoverCard } from "@/components/app/ProjectCoverCard";
import { PROJECT_CARD_GRID_STYLE } from "@/components/app/script-card-dimensions";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";
import { LaperApiError } from "@/lib/laper-api";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getAlignedModeConfigError } from "@/lib/app-storage";
import { beginCreateProject } from "@/lib/modals/create-project-flow";
import {
  bindLaperApiSession,
  isRemoteProjectsEnabled,
  listAppProjects,
  restoreAppProject,
  subscribeAppProjectsChanged,
  type AppProject,
  type ProjectListMode,
} from "@/lib/projects";
import { defaultPostAuthPath } from "@/lib/auth";
import { Dl } from "@/lib/modals/dl";
import { pathAfterCreateProject } from "@/lib/navigate-after-create-project";

function resolveAuthorLabel(user: User | null, fallback: string) {
  if (!user) return fallback;
  return (
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.nickname as string | undefined) ||
    user.email?.split("@")[0] ||
    fallback
  );
}

export function ProjectListView({ mode }: { mode: ProjectListMode }) {
  const { dict, locale } = useDictionary();
  const list = dict.app.list;
  const shell = dict.app.shell;
  const router = useRouter();
  const searchParams = useSearchParams();
  const [projects, setProjects] = useState<AppProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [authorLabel, setAuthorLabel] = useState(shell.userFallback);

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const alignedError = getAlignedModeConfigError();
    if (alignedError) {
      setLoadError(alignedError);
      setLoading(false);
      return;
    }
    try {
      if (isRemoteProjectsEnabled()) {
        await bindLaperApiSession();
      }
      const rows = await listAppProjects(mode);
      setProjects(rows);
    } catch (err) {
      if (err instanceof LaperApiError && err.isUnauthorized) {
        const next = encodeURIComponent(defaultPostAuthPath(locale));
        router.replace(`/login?next=${next}`);
        return;
      }
      setLoadError(err instanceof Error ? err.message : list.loading);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, [locale, mode, router, list.loading]);

  useEffect(() => {
    void refresh();
    return subscribeAppProjectsChanged(() => {
      void refresh();
    });
  }, [refresh]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setAuthorLabel(resolveAuthorLabel(data.user, shell.userFallback));
    });
  }, [shell.userFallback]);

  const handleCreate = useCallback(() => {
    void beginCreateProject((projectId) => {
      router.push(
        pathAfterCreateProject(locale, projectId, {
          showCreateSuccessToast: true,
        }),
      );
    });
  }, [locale, router]);

  useEffect(() => {
    if (searchParams.get("create") !== "1" || mode === "trash") return;
    router.replace(
      localePath(
        locale,
        mode === "recents" ? "app/recents" : "app/all_projects",
      ),
    );
    handleCreate();
  }, [searchParams, handleCreate, mode, locale, router]);

  const title =
    mode === "recents"
      ? shell.recents
      : mode === "trash"
        ? shell.trash
        : shell.projects;

  const emptyText =
    mode === "trash"
      ? list.emptyTrash
      : mode === "recents"
        ? list.emptyRecents
        : list.emptyProjects;

  const showActions = mode !== "trash";
  const timeSource =
    mode === "recents"
      ? ("lastOpenedAt" as const)
      : mode === "trash"
        ? ("deletedAt" as const)
        : ("updatedAt" as const);

  return (
    <MainPageLayout title={title}>
      {loadError && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {loadError}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">{list.loading}</p>
      ) : (
        <div style={PROJECT_CARD_GRID_STYLE}>
          {showActions && (
            <>
              <AddProjectCard onClick={handleCreate} />
              <ImportProjectCard onClick={() => Dl.open("fdx-import", {})} />
            </>
          )}
          {projects.map((project) => (
            <ProjectCoverCard
              key={project.id}
              project={project}
              locale={locale}
              timeSource={timeSource}
              authorLabel={authorLabel}
              emptySubtitle={list.projectCardEmptySubtitle}
              muted={mode === "trash"}
              onRestore={
                mode === "trash"
                  ? () => {
                      void restoreAppProject(project.id).then(refresh);
                    }
                  : undefined
              }
            />
          ))}
          {!showActions && projects.length === 0 && (
            <p className="col-span-full text-sm text-muted-foreground">
              {emptyText}
            </p>
          )}
        </div>
      )}
    </MainPageLayout>
  );
}
