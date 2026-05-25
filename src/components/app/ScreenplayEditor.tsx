"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { PlateScreenplayEditor } from "@/components/app/editor/PlateScreenplayEditor";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { WritingStatsModal } from "@/components/app/project/WritingStatsModal";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { ScriptEditorCanvas } from "@/components/app/project/ScriptEditorCanvas";
import { ScriptEditorFooter } from "@/components/app/project/ScriptEditorFooter";
import { ScriptCoverView } from "@/components/app/project/ScriptCoverView";
import { ScriptViewModeToggle } from "@/components/app/project/ScriptViewModeToggle";
import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import { computeScriptMetricsFromPlateNodes } from "@/lib/laper-loro";
import { loadAppProjectScript } from "@/lib/projects";

export function ScreenplayEditor({ projectId }: { projectId: string }) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const [title, setTitle] = useState("");
  const [statsOpen, setStatsOpen] = useState(false);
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
  } = useProjectScript();

  const scriptMetrics = useMemo(() => {
    if (!projectDoc) return null;
    const root = projectDoc.getPlateRoot(episodeId);
    return computeScriptMetricsFromPlateNodes(root, selectedSceneId);
  }, [projectDoc, episodeId, plateValue, selectedSceneId, remoteApplyRevision]);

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

  const handleChange = useCallback(
    (nodes: Parameters<typeof savePlate>[0]) => {
      savePlate(nodes);
    },
    [savePlate],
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
              disabled={!scriptMetrics}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-sidebar-accent disabled:opacity-40"
              title={p.writingProgress}
              aria-label={p.writingProgress}
            >
              <BarChart3 className="h-4 w-4" strokeWidth={1.75} />
            </button>
          }
        />
      </div>

      {viewMode === "cover" ? (
        <ScriptCoverView title={title} />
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
            shortcutsHint={dict.app.editor.shortcuts}
            scriptFormat={scriptFormat}
            paginationMode={paginationMode}
            scrollToNodeIndex={selectedSceneNodeIndex}
            onChange={({ nodes }) => handleChange(nodes)}
          />
        </ScriptEditorCanvas>
      )}

      {scriptMetrics ? (
        <WritingStatsModal
          open={statsOpen}
          onClose={() => setStatsOpen(false)}
          metrics={scriptMetrics}
        />
      ) : null}
    </div>
  );
}
