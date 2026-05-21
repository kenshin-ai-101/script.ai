"use client";

import { useMemo, useState } from "react";
import { Clapperboard, FileText, Globe, LayoutGrid, Zap } from "lucide-react";

import { LaperAiFab } from "@/components/app/project/LaperAiFab";
import { ProjectAnimatedSegmentedControl } from "@/components/app/project/ProjectAnimatedSegmentedControl";
import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { ProjectWritingCollabPanel } from "@/components/app/project/ProjectWritingCollabPanel";
import { ToolPanelAIUsage } from "@/components/app/project/ToolPanelAIUsage";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import type { PaginationMode, ScriptFormat } from "@/lib/project-script-ui";

type ProjectWritingToolPanelProps = {
  collapsed: boolean;
  onToggleCollapse: () => void;
};

type ToolTab = "info" | "collaboration";

function ToolSectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-sm font-medium text-muted-foreground/60">
      {children}
    </div>
  );
}

function ToolStatRow({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex h-9 items-center justify-between border-b border-border/50">
      <span className="text-base text-muted-foreground">{label}</span>
      <span className="text-base text-foreground tabular-nums">{value}</span>
    </div>
  );
}

/** Production `ti` — writing tool panel (Info / Collaboration tabs). */
export function ProjectWritingToolPanel({
  collapsed,
  onToggleCollapse,
}: ProjectWritingToolPanelProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const tp = p.toolPanel;
  const collabTitle = dict.app.project.collab.title;
  const [tab, setTab] = useState<ToolTab>("info");

  const {
    projectDoc,
    episodeId,
    plateValue,
    paginationMode,
    setPaginationMode,
    scriptFormat,
    setScriptFormat,
  } = useProjectScript();

  const counts = useMemo(() => {
    if (!projectDoc) {
      return {
        scenes: 0,
        characters: 0,
        locations: 0,
        beats: 0,
        shots: 0,
        relations: 0,
      };
    }
    return {
      scenes: projectDoc.listScenes(episodeId).length,
      characters: projectDoc.listCharacters().length,
      locations: projectDoc.listLocations().length,
      beats: projectDoc.listBeats(episodeId).length,
      shots: projectDoc.listShots(episodeId).length,
      relations: 0,
    };
  }, [projectDoc, episodeId, plateValue]);

  const tabItems = useMemo(
    () =>
      [
        { value: "info" as const, label: tp.tabInfo },
        { value: "collaboration" as const, label: collabTitle },
      ] as const,
    [tp.tabInfo, collabTitle],
  );

  const paginationItems = useMemo(
    () =>
      [
        { value: "normal" as PaginationMode, label: tp.pagNormal },
        {
          value: "page" as PaginationMode,
          label: tp.pagPage,
          icon: FileText,
        },
        {
          value: "speed" as PaginationMode,
          label: tp.pagSpeed,
          icon: Zap,
        },
      ] as const,
    [tp.pagNormal, tp.pagPage, tp.pagSpeed],
  );

  const formatItems = useMemo(
    () =>
      [
        {
          value: "hollywood" as ScriptFormat,
          label: tp.formatHollywood,
          icon: Clapperboard,
        },
        { value: "asian" as ScriptFormat, label: tp.formatAsian, icon: Globe },
      ] as const,
    [tp.formatHollywood, tp.formatAsian],
  );

  if (collapsed) {
    return (
      <div className="flex flex-col items-center pt-2">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          title={tp.expand}
          aria-label={tp.expand}
        >
          <LayoutGrid className="h-[18px] w-[18px] rotate-180" strokeWidth={1.75} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-border">
        <ProjectPanelToolbar
          title={tp.writing}
          noDivider
          actions={
            <button
              type="button"
              onClick={onToggleCollapse}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
              title={tp.collapse}
              aria-label={tp.collapse}
            >
              <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
            </button>
          }
        />
        <div className="px-3 pb-3">
          <LaperAiFab />
        </div>
      </div>

      <div className="shrink-0 px-3 py-2">
        <ProjectAnimatedSegmentedControl
          items={[...tabItems]}
          value={tab}
          onChange={setTab}
          fullWidth
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="px-3">
          {tab === "info" ? (
            <div className="space-y-6 py-3">
              <div className="space-y-2">
                <ToolSectionTitle>{tp.sectionPagination}</ToolSectionTitle>
                <ProjectAnimatedSegmentedControl
                  items={[...paginationItems]}
                  value={paginationMode}
                  onChange={setPaginationMode}
                  fullWidth
                  iconOnly
                  activeShowLabel
                />
              </div>

              <div className="space-y-2">
                <ToolSectionTitle>{tp.sectionFormat}</ToolSectionTitle>
                <ProjectAnimatedSegmentedControl
                  items={[...formatItems]}
                  value={scriptFormat}
                  onChange={setScriptFormat}
                  fullWidth
                />
              </div>

              <div className="space-y-2">
                <ToolSectionTitle>{tp.sectionAIUsage}</ToolSectionTitle>
                <ToolPanelAIUsage />
              </div>

              <div className="space-y-2">
                <ToolSectionTitle>{tp.sectionData}</ToolSectionTitle>
                <div>
                  <ToolStatRow label={tp.sceneCount} value={counts.scenes} />
                  <ToolStatRow label={tp.characterCount} value={counts.characters} />
                  <ToolStatRow label={tp.locationCount} value={counts.locations} />
                  <ToolStatRow label={tp.beatCount} value={counts.beats} />
                  <ToolStatRow label={tp.shotCount} value={counts.shots} />
                  <ToolStatRow label={tp.relationCount} value={counts.relations} />
                </div>
              </div>
            </div>
          ) : (
            <ProjectWritingCollabPanel />
          )}
        </div>
      </div>
    </div>
  );
}
