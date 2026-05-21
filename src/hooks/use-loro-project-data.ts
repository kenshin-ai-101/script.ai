"use client";

import { useMemo } from "react";

import { useProjectScript } from "@/components/app/project/project-script-context";
import { computeScriptMetricsFromPlateNodes } from "@/lib/laper-loro/script-metrics";
import type {
  LoroBeat,
  LoroCharacter,
  LoroLocation,
  LoroProp,
  LoroScene,
} from "@/lib/laper-loro/schema";

export function useLoroProjectData() {
  const {
    projectDoc,
    episodeId,
    plateValue,
    selectedSceneNodeIndex,
    selectedSceneId,
  } = useProjectScript();

  const scenes = useMemo((): LoroScene[] => {
    if (!projectDoc) return [];
    return projectDoc.listScenes(episodeId);
  }, [projectDoc, episodeId, plateValue]);

  const beats = useMemo((): LoroBeat[] => {
    if (!projectDoc) return [];
    return projectDoc.listBeats(episodeId);
  }, [projectDoc, episodeId, plateValue]);

  const characters = useMemo((): LoroCharacter[] => {
    if (!projectDoc) return [];
    return projectDoc.listCharacters();
  }, [projectDoc, plateValue]);

  const locations = useMemo((): LoroLocation[] => {
    if (!projectDoc) return [];
    return projectDoc.listLocations();
  }, [projectDoc, plateValue]);

  const props = useMemo((): LoroProp[] => {
    if (!projectDoc) return [];
    return projectDoc.listProps();
  }, [projectDoc, plateValue]);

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
