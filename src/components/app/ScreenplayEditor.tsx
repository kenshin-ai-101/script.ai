"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, Download } from "lucide-react";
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
import { computeScriptMetricsFromPlateNodes } from "@/lib/laper-loro/script-metrics";
import { loadAppProjectScript } from "@/lib/projects";

export function ScreenplayEditor({ projectId }: { projectId: string }) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [statsOpen, setStatsOpen] = useState(false);
  const hydrated = useHydrated();
  const {
    plateValue,
    loading,
    error,
    syncStatus,
    syncReady,
    remoteApplyRevision,
    savePlate,
    projectDoc,
    episodeId,
    viewMode,
    setViewMode,
    scriptFormat,
    selectedSceneNodeIndex,
    selectedSceneId,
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
      setSaveState("saving");
      savePlate(nodes);
      setSaveState("saved");
      window.setTimeout(() => setSaveState("idle"), 1200);
    },
    [savePlate],
  );

  const footerPage = scriptMetrics?.activePage ?? 1;
  const footerScene = scriptMetrics?.activeSceneNumber ?? 1;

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
            <div className="flex items-center gap-2">
              <ScriptViewModeToggle value={viewMode} onChange={setViewMode} />
              <button
                type="button"
                onClick={() => setStatsOpen(true)}
                disabled={!scriptMetrics}
                className="hidden items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground disabled:opacity-40 sm:inline-flex"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                {p.writingProgress}
              </button>
            </div>
          }
          actions={
            <>
              <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline">
                {saveState === "saving"
                  ? dict.app.editor.saving
                  : saveState === "saved"
                    ? dict.app.editor.saved
                    : ""}
              </span>
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                title={p.exportScript}
                aria-label={p.exportScript}
              >
                <Download className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </>
          }
        />
      </div>

      {viewMode === "cover" ? (
        <ScriptCoverView title={title} />
      ) : (
        <ScriptEditorCanvas
          footer={
            <ScriptEditorFooter
              page={footerPage}
              scene={footerScene}
              syncStatus={syncStatus}
              syncReady={syncReady}
            />
          }
        >
          <PlateScreenplayEditor
            key={`${projectId}-${remoteApplyRevision}`}
            editorKey={`${projectId}-${remoteApplyRevision}`}
            initialValue={plateValue}
            placeholder={dict.app.editorPlaceholder}
            shortcutsHint={dict.app.editor.shortcuts}
            scriptFormat={scriptFormat}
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
