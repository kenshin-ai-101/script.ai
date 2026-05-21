"use client";

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";

import { ProjectPanelCard } from "@/components/app/project/ProjectPanelCard";
import { ProjectScriptProvider, useProjectScript } from "@/components/app/project/project-script-context";
import { ProjectSidebar } from "@/components/app/project/ProjectSidebar";
import { ProjectViewHeader } from "@/components/app/project/ProjectViewHeader";
import { LaperAiFab } from "@/components/app/project/LaperAiFab";
import { ProjectCreativeStudioPanel } from "@/components/app/project/ProjectCreativeStudioPanel";
import { ProjectWritingToolPanel } from "@/components/app/project/ProjectWritingToolPanel";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  PROJECT_ASSETS_TOOL_PANEL_WIDTH_PX,
  PROJECT_CONTENT_GAP_PX,
  PROJECT_SIDEBAR_WIDTH_PX,
  PROJECT_TOOL_PANEL_COLLAPSED_PX,
  PROJECT_TOOL_PANEL_WIDTH_PX,
} from "@/lib/project-layout";
import type { ProjectDimensionId } from "@/lib/project-dimensions";
import { parseProjectDimensionFromPath } from "@/lib/project-routes";

type ProjectWorkspaceLayoutProps = {
  projectId: string;
  episodeId: string;
  children: React.ReactNode;
};

function ProjectWorkspaceShell({
  projectId,
  episodeId,
  children,
}: ProjectWorkspaceLayoutProps) {
  const pathname = usePathname();
  const { dict } = useDictionary();
  const activeDimension = parseProjectDimensionFromPath(
    pathname,
  ) as ProjectDimensionId;
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [toolPanelCollapsed, setToolPanelCollapsed] = useState(false);
  const { syncStatus } = useProjectScript();

  const showWritingPanel = activeDimension === "script";
  const showAssetsPanel = activeDimension === "assets";
  const syncLabel = useMemo(() => {
    switch (syncStatus) {
      case "SYNCED":
      case "IDLE":
        return dict.app.editor.syncLive;
      case "local":
        return dict.app.editor.syncLocal;
      case "CONNECTING":
        return dict.app.editor.syncConnecting;
      case "SYNCING":
        return dict.app.editor.syncSyncing;
      case "DISCONNECTED":
        return dict.app.editor.syncDisconnected;
      case "error":
        return dict.app.editor.syncError;
      case "offline":
        return dict.app.editor.syncOffline;
      default:
        return "";
    }
  }, [syncStatus, dict.app.editor]);

  const sidebarStyle = useMemo(
    () => ({
      width: sidebarVisible ? PROJECT_SIDEBAR_WIDTH_PX : 0,
    }),
    [sidebarVisible],
  );

  const rightPanelStyle = useMemo(() => {
    if (showAssetsPanel) {
      return { width: PROJECT_ASSETS_TOOL_PANEL_WIDTH_PX };
    }
    if (!showWritingPanel) return { width: 0 };
    return {
      width: toolPanelCollapsed
        ? PROJECT_TOOL_PANEL_COLLAPSED_PX
        : PROJECT_TOOL_PANEL_WIDTH_PX,
    };
  }, [showAssetsPanel, showWritingPanel, toolPanelCollapsed]);

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-sidebar">
      <ProjectViewHeader
        sidebarVisible={sidebarVisible}
        onToggleSidebar={() => setSidebarVisible((v) => !v)}
        syncLabel={syncLabel}
      />

      <div
        className="flex min-h-0 flex-1 px-2 pb-2 transition-[gap] duration-300"
        style={{ gap: sidebarVisible ? PROJECT_CONTENT_GAP_PX : 0 }}
      >
        <div
          className="h-full min-h-0 shrink-0 overflow-hidden transition-[width] duration-300 ease-out"
          style={sidebarStyle}
        >
          <ProjectSidebar
            projectId={projectId}
            episodeId={episodeId}
            activeDimension={activeDimension}
            visible={sidebarVisible}
          />
        </div>

        <div
          className="flex min-h-0 min-w-0 flex-1 gap-2"
          style={{ gap: PROJECT_CONTENT_GAP_PX }}
        >
          <ProjectPanelCard className="relative flex min-h-0 min-w-0 flex-1 flex-col">
            {children}
          </ProjectPanelCard>

          {showWritingPanel || showAssetsPanel ? (
            <div
              className="h-full min-h-0 shrink-0 overflow-hidden transition-[width] duration-300 ease-out"
              style={rightPanelStyle}
            >
              <ProjectPanelCard className="h-full">
                {showAssetsPanel ? (
                  <ProjectCreativeStudioPanel />
                ) : (
                  <ProjectWritingToolPanel
                    collapsed={toolPanelCollapsed}
                    onToggleCollapse={() =>
                      setToolPanelCollapsed((v) => !v)
                    }
                  />
                )}
              </ProjectPanelCard>
            </div>
          ) : null}
        </div>
      </div>
      {showWritingPanel ? <LaperAiFab /> : null}
    </div>
  );
}

/** Production ClassicProject shell: sidebar + main card + writing tool panel. */
export function ProjectWorkspaceLayout({
  projectId,
  episodeId,
  children,
}: ProjectWorkspaceLayoutProps) {
  return (
    <ProjectScriptProvider projectId={projectId} episodeId={episodeId}>
      <ProjectWorkspaceShell projectId={projectId} episodeId={episodeId}>
        {children}
      </ProjectWorkspaceShell>
    </ProjectScriptProvider>
  );
}
