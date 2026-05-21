"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useHydrated } from "@/hooks/use-hydrated";
import { useLoroScriptSession } from "@/hooks/use-loro-script-session";
import type { LoroProjectDoc } from "@/lib/laper-loro/project-doc";
import { removeSceneFromPlate } from "@/lib/laper-loro/scenes-sync";
import {
  loadPaginationMode,
  loadScriptFormat,
  loadScriptViewMode,
  savePaginationMode,
  saveScriptFormat,
  saveScriptViewMode,
  type PaginationMode,
  type ScriptFormat,
  type ScriptViewMode,
} from "@/lib/project-script-ui";

type ProjectScriptContextValue = ReturnType<typeof useLoroScriptSession> & {
  projectDoc: LoroProjectDoc | null;
  episodeId: string;
  viewMode: ScriptViewMode;
  setViewMode: (mode: ScriptViewMode) => void;
  scriptFormat: ScriptFormat;
  setScriptFormat: (format: ScriptFormat) => void;
  paginationMode: PaginationMode;
  setPaginationMode: (mode: PaginationMode) => void;
  selectedSceneNodeIndex: number | null;
  selectedSceneId: string | null;
  selectScene: (nodeIndex: number, sceneId: string) => void;
  deleteScene: (sceneId: string) => Promise<void>;
  selectedShotId: string | null;
  selectShot: (shotId: string) => void;
  deleteShot: (shotId: string) => Promise<void>;
};

const ProjectScriptContext = createContext<ProjectScriptContextValue | null>(
  null,
);

export function ProjectScriptProvider({
  projectId,
  episodeId: episodeIdFromRoute,
  children,
}: {
  projectId: string;
  episodeId: string;
  children: ReactNode;
}) {
  const hydrated = useHydrated();
  const session = useLoroScriptSession(projectId, episodeIdFromRoute);
  const { persist } = session;
  const projectDoc = session.projectDoc;
  const episodeId = session.episodeId;
  const [viewMode, setViewModeState] = useState<ScriptViewMode>("script");
  const [scriptFormat, setScriptFormatState] = useState<ScriptFormat>("hollywood");
  const [paginationMode, setPaginationModeState] =
    useState<PaginationMode>("normal");
  const [selectedSceneNodeIndex, setSelectedSceneNodeIndex] = useState<
    number | null
  >(null);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [selectedShotId, setSelectedShotId] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    setViewModeState(loadScriptViewMode(projectId));
    setScriptFormatState(loadScriptFormat(projectId));
    setPaginationModeState(loadPaginationMode(projectId));
  }, [projectId, hydrated]);

  const setViewMode = useCallback(
    (mode: ScriptViewMode) => {
      setViewModeState(mode);
      saveScriptViewMode(projectId, mode);
    },
    [projectId],
  );

  const setScriptFormat = useCallback(
    (format: ScriptFormat) => {
      setScriptFormatState(format);
      saveScriptFormat(projectId, format);
    },
    [projectId],
  );

  const setPaginationMode = useCallback(
    (mode: PaginationMode) => {
      setPaginationModeState(mode);
      savePaginationMode(projectId, mode);
    },
    [projectId],
  );

  const selectScene = useCallback((nodeIndex: number, sceneId: string) => {
    setSelectedSceneNodeIndex(nodeIndex);
    setSelectedSceneId(sceneId);
  }, []);

  const selectShot = useCallback((shotId: string) => {
    setSelectedShotId(shotId);
  }, []);

  const deleteShot = useCallback(
    async (shotId: string) => {
      if (!projectDoc) return;
      projectDoc.deleteShot(episodeId, shotId);
      await persist();
      const shots = projectDoc.listShots(episodeId);
      if (selectedShotId === shotId) {
        setSelectedShotId(shots[0]?.id ?? null);
      }
    },
    [projectDoc, episodeId, persist, selectedShotId],
  );

  const deleteScene = useCallback(
    async (sceneId: string) => {
      if (!projectDoc) return;
      projectDoc.deleteScene(episodeId, sceneId);
      const next = removeSceneFromPlate(session.plateValue ?? [], sceneId);
      await session.savePlate(next);
      const scenes = projectDoc.listScenes(episodeId);
      const first = scenes[0];
      if (!first) {
        setSelectedSceneId(null);
        setSelectedSceneNodeIndex(null);
        return;
      }
      const idx = next.findIndex(
        (n) =>
          "type" in n &&
          n.type === "scene_heading" &&
          (n as { sceneId?: string }).sceneId === first.id,
      );
      if (idx >= 0) selectScene(idx, first.id);
    },
    [session, projectDoc, episodeId, selectScene],
  );

  const value = useMemo(
    () => ({
      ...session,
      projectDoc,
      episodeId,
      viewMode,
      setViewMode,
      scriptFormat,
      setScriptFormat,
      paginationMode,
      setPaginationMode,
      selectedSceneNodeIndex,
      selectedSceneId,
      selectScene,
      deleteScene,
      selectedShotId,
      selectShot,
      deleteShot,
    }),
    [
      session,
      projectDoc,
      episodeId,
      viewMode,
      setViewMode,
      scriptFormat,
      setScriptFormat,
      paginationMode,
      setPaginationMode,
      selectedSceneNodeIndex,
      selectedSceneId,
      selectScene,
      deleteScene,
      selectedShotId,
      selectShot,
      deleteShot,
    ],
  );

  return (
    <ProjectScriptContext.Provider value={value}>
      {children}
    </ProjectScriptContext.Provider>
  );
}

export function useProjectScript() {
  const ctx = useContext(ProjectScriptContext);
  if (!ctx) {
    throw new Error("useProjectScript must be used within ProjectScriptProvider");
  }
  return ctx;
}
