"use client";

import { useMemo } from "react";

import { useProjectScript } from "@/components/app/project/project-script-context";
import {
  computeScriptMetricsFromPlateNodes,
  type LoroBeat,
  type LoroCharacter,
  type LoroLocation,
  type LoroProp,
  type LoroScene,
} from "@/lib/laper-loro";

export function useLoroProjectData() {
  const {
    projectDoc,
    episodeId,
    plateValue,
    docRevision,
    selectedSceneNodeIndex,
    selectedSceneId,
  } = useProjectScript();

  const scenes = useMemo((): LoroScene[] => {
    if (!projectDoc) return [];
    return projectDoc.listScenes(episodeId);
  }, [projectDoc, episodeId, plateValue]);

  const beats = useMemo((): LoroBeat[] => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listBeats(episodeId);
  }, [projectDoc, episodeId, docRevision]);

  const characters = useMemo((): LoroCharacter[] => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listCharacters();
  }, [projectDoc, docRevision]);

  const locations = useMemo((): LoroLocation[] => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listLocations();
  }, [projectDoc, docRevision]);

  const props = useMemo((): LoroProp[] => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listProps();
  }, [projectDoc, docRevision]);

  const coverMeta = useMemo(() => {
    if (!projectDoc) return {};
    return projectDoc.getCoverMeta();
  }, [projectDoc, plateValue]);

  const scriptMetrics = useMemo(() => {
    if (!projectDoc) return null;
    const root = projectDoc.getPlateRoot(episodeId);
    return computeScriptMetricsFromPlateNodes(root, selectedSceneId);
  }, [projectDoc, episodeId, plateValue, selectedSceneId]);

  return {
    episodeId,
    projectDoc,
    scenes,
    beats,
    characters,
    locations,
    props,
    coverMeta,
    scriptMetrics,
    selectedSceneNodeIndex,
    selectedSceneId,
  };
}

export type { LoroBeat, LoroCharacter, LoroLocation, LoroProp, LoroScene };
