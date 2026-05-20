"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";

import { PlateScreenplayEditor } from "@/components/app/editor/PlateScreenplayEditor";
import { CollaboratorsBadge } from "@/components/app/project/CollaboratorsBadge";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { ScriptEditorCanvas } from "@/components/app/project/ScriptEditorCanvas";
import { ScriptEditorFooter } from "@/components/app/project/ScriptEditorFooter";
import { ScriptFormatToggle } from "@/components/app/project/ScriptFormatToggle";
import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import { extractScenesFromPlate } from "@/lib/plate-scenes";
import { loadAppProjectScript } from "@/lib/projects";

const LIVE_SYNC = new Set(["SYNCED", "IDLE", "local"]);

export function ScreenplayEditor({ projectId }: { projectId: string }) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  const {
    plateValue,
    loading,
    error,
    syncStatus,
    remoteTick,
    savePlate,
  } = useProjectScript();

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

  const sceneCount = plateValue
    ? extractScenesFromPlate(plateValue).length
    : 1;

  if (loading) {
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

  const showCollaborators = LIVE_SYNC.has(syncStatus);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="sticky top-0 z-10 shrink-0 bg-background">
        <ProjectPanelToolbar
          title={title || p.scriptTitle}
          center={<ScriptFormatToggle />}
          actions={
            <>
              <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline">
                {saveState === "saving"
                  ? dict.app.editor.saving
                  : saveState === "saved"
                    ? dict.app.editor.saved
                    : ""}
              </span>
              <Button
                variant="ghost"
                size="small"
                className="h-8 w-8 rounded-lg p-0"
                title={p.statsTitle}
                aria-label={p.statsTitle}
                onClick={() => {
                  /* production opens writing stats modal */
                }}
              >
                <BarChart3 className="h-4 w-4" />
              </Button>
            </>
          }
        />
      </div>

      <div className="min-h-0 flex-1 overflow-hidden p-3 md:p-4">
        <ScriptEditorCanvas
          header={showCollaborators ? <CollaboratorsBadge /> : undefined}
          footer={
            <ScriptEditorFooter
              page={1}
              scene={sceneCount}
              syncStatus={syncStatus}
            />
          }
        >
          <PlateScreenplayEditor
            editorKey={`${projectId}-${remoteTick}`}
            initialValue={plateValue}
            placeholder={dict.app.editorPlaceholder}
            formatLabel={dict.app.editor.formatLabel}
            shortcutsHint={dict.app.editor.shortcuts}
            onChange={({ nodes }) => handleChange(nodes)}
          />
        </ScriptEditorCanvas>
      </div>
    </div>
  );
}
