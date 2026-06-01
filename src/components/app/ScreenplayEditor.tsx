"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BarChart3 } from "lucide-react";
import { PlateScreenplayEditor } from "@/components/app/editor/PlateScreenplayEditor";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { WritingStatsModal } from "@/components/app/project/WritingStatsModal";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { ScriptEditorCanvas } from "@/components/app/project/ScriptEditorCanvas";
import { ScriptEditorFooter } from "@/components/app/project/ScriptEditorFooter";
import { StoryOutlineView } from "@/components/app/project/beats/StoryOutlineView";
import { ScriptCoverView } from "@/components/app/project/ScriptCoverView";
import { ScriptViewModeToggle } from "@/components/app/project/ScriptViewModeToggle";
import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import { computeScriptMetricsFromPlateNodes } from "@/lib/laper-loro";
import { loadAppProjectScript } from "@/lib/projects";
import {
  countWritingWords,
  recordWritingStatsDelta,
} from "@/lib/writing-daily-stats";

export function ScreenplayEditor({ projectId }: { projectId: string }) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const [title, setTitle] = useState("");
  const [statsOpen, setStatsOpen] = useState(false);
  const lastTrackedWordCountRef = useRef<number | null>(null);
  const lastEditAtRef = useRef<number | null>(null);
  const statsBaselineKeyRef = useRef("");
  const hydrated = useHydrated();
  const {
    plateValue,
    loading,
    error,
    remoteApplyRevision,
    savePlate,
    projectDoc,
    episodeId,
    viewMode,
    setViewMode,
    paginationMode,
    scriptFormat,
    selectedSceneNodeIndex,
    selectedSceneId,
    syncStatus,
    syncReady,
    persist,
  } = useProjectScript();

  const scriptMetrics = useMemo(() => {
    if (!projectDoc) return null;
    void plateValue;
    void remoteApplyRevision;
    const root = projectDoc.getPlateRoot(episodeId);
    return computeScriptMetricsFromPlateNodes(root, selectedSceneId);
  }, [projectDoc, episodeId, plateValue, selectedSceneId, remoteApplyRevision]);

  const currentWordCount = useMemo(
    () => countWritingWords(plateValue),
    [plateValue],
  );

  useEffect(() => {
    let cancelled = false;
    void loadAppProjectScript(projectId)
      .then((project) => {
        if (!cancelled) setTitle(project.title);
      })
      .catch(() => {
        /* optional */
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const statsBaselineKey = `${projectId}-${remoteApplyRevision}`;

  useEffect(() => {
    if (statsBaselineKeyRef.current === statsBaselineKey) return;
    statsBaselineKeyRef.current = statsBaselineKey;
    lastTrackedWordCountRef.current = countWritingWords(plateValue);
    lastEditAtRef.current = null;
  }, [statsBaselineKey, plateValue]);

  const handleChange = useCallback(
    (nodes: Parameters<typeof savePlate>[0]) => {
      const previousWordCount =
        lastTrackedWordCountRef.current ?? countWritingWords(nodes);
      const nextWordCount = countWritingWords(nodes);
      lastEditAtRef.current = recordWritingStatsDelta({
        previousWordCount,
        nextWordCount,
        previousEditAt: lastEditAtRef.current,
      });
      lastTrackedWordCountRef.current = nextWordCount;
      savePlate(nodes);
    },
    [savePlate],
  );

  const storyOutline = useMemo(() => {
    if (!projectDoc) return "";
    void remoteApplyRevision;
    return projectDoc.getStoryOutline(episodeId);
  }, [projectDoc, episodeId, remoteApplyRevision]);

  const outlineTitle = useMemo(() => {
    if (!projectDoc) return title;
    void remoteApplyRevision;
    const cover = projectDoc.getCoverMeta();
    const episode = projectDoc
      .listEpisodes()
      .find((entry) => entry.id === episodeId);
    return (
      cover.projectTitle?.trim() ||
      episode?.title?.trim() ||
      title ||
      p.beats.unnamed
    );
  }, [projectDoc, episodeId, title, p.beats.unnamed, remoteApplyRevision]);

  const outlineDate = useMemo(() => {
    if (!projectDoc) return "";
    void remoteApplyRevision;
    return projectDoc.getCoverMeta().coverDate ?? "";
  }, [projectDoc, remoteApplyRevision]);

  const saveStoryOutline = useCallback(
    async (text: string) => {
      if (!projectDoc) return;
      if (projectDoc.getStoryOutline(episodeId) === text) return;
      projectDoc.setStoryOutline(episodeId, text);
      await persist();
    },
    [projectDoc, episodeId, persist],
  );

  if (!hydrated || loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
      </div>
    );
  }

  if (error || !plateValue) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8">
        <p className="text-sm text-muted-foreground">{dict.app.list.notFound}</p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="sticky top-0 z-10 shrink-0 border-b border-border bg-background">
        <ProjectPanelToolbar
          title={p.dimensions.script}
          center={
            <ScriptViewModeToggle value={viewMode} onChange={setViewMode} />
          }
          actions={
            <button
              type="button"
              onClick={() => setStatsOpen(true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-sidebar-accent"
              title={p.stats.writingTitle}
              aria-label={p.stats.writingTitle}
            >
              <BarChart3 className="h-4 w-4" strokeWidth={1.75} />
            </button>
          }
        />
      </div>

      {viewMode === "cover" ? (
        <ScriptCoverView title={title} />
      ) : viewMode === "outline" ? (
        <StoryOutlineView
          title={outlineTitle}
          dateLabel={outlineDate}
          value={storyOutline}
          placeholder={p.beats.board.storyOutlinePlaceholder}
          onChange={(text) => void saveStoryOutline(text)}
        />
      ) : (
        <ScriptEditorCanvas
          footer={
            scriptMetrics ? (
              <ScriptEditorFooter
                page={scriptMetrics.activePage}
                scene={scriptMetrics.activeSceneNumber}
                syncStatus={syncStatus}
                syncReady={syncReady}
              />
            ) : null
          }
        >
          <PlateScreenplayEditor
            key={`${projectId}-${remoteApplyRevision}`}
            editorKey={`${projectId}-${remoteApplyRevision}`}
            initialValue={plateValue}
            placeholder={dict.app.editorPlaceholder}
            scriptFormat={scriptFormat}
            paginationMode={paginationMode}
            scrollToNodeIndex={selectedSceneNodeIndex}
            onChange={({ nodes }) => handleChange(nodes)}
          />
        </ScriptEditorCanvas>
      )}

      <WritingStatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        currentWordCount={currentWordCount}
      />
    </div>
  );
}
