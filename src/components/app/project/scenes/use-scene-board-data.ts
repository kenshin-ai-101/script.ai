"use client";

import { useMemo } from "react";
import type { Descendant } from "slate";

import {
  computeScriptMetricsFromPlateNodes,
  type LoroCharacter,
  type LoroScene,
  type LoroProjectDoc,
} from "@/lib/laper-loro";
import {
  sceneBoardHeaderCaption,
  sceneBoardMetaLine,
} from "@/lib/scene-board-labels";
import { sceneBoardPosition } from "@/lib/scene-board-layout";

export type SceneBoardItem = {
  scene: LoroScene;
  index: number;
  position: { x: number; y: number };
  headerCaption: string;
  metaLine: string;
  timeShortLabel: string;
  characterCount: number;
  propCount: number;
  locationCount: number;
  dialogueCount: number;
  lineCount: number;
  pageEighthsLabel: string;
  characterBadges: {
    id: string;
    name: string;
    initial: string;
    color: string;
  }[];
};

const FALLBACK_CHARACTER_COLORS = [
  "#e85d5d",
  "#3b82f6",
  "#22c55e",
  "#a855f7",
  "#f59e0b",
  "#06b6d4",
] as const;

function orderScenesByPlate(
  scenes: LoroScene[],
  plateValue: Descendant[] | null,
): LoroScene[] {
  if (!plateValue?.length) return scenes;
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const ordered: LoroScene[] = [];
  const seen = new Set<string>();
  for (const node of plateValue) {
    if (!("type" in node) || node.type !== "scene_heading") continue;
    const sceneId = (node as { sceneId?: string }).sceneId;
    if (!sceneId || seen.has(sceneId)) continue;
    const scene = byId.get(sceneId);
    if (scene) {
      ordered.push(scene);
      seen.add(sceneId);
    }
  }
  for (const scene of scenes) {
    if (!seen.has(scene.id)) ordered.push(scene);
  }
  return ordered;
}

function formatTimeShort(
  timeOfDay: string | undefined,
  labels: Record<string, string>,
): string {
  const key = timeOfDay ?? "DAY";
  return labels[key] ?? key;
}

function sceneCharacterBadges(
  metric: { characterDialogues: Record<string, number> } | undefined,
  characters: LoroCharacter[],
) {
  if (!metric) return [];
  const byId = new Map(characters.map((character) => [character.id, character]));

  return Object.entries(metric.characterDialogues)
    .sort(([, a], [, b]) => b - a)
    .map(([id], index) => {
      const character = byId.get(id);
      const name = character?.name?.trim() || id;
      return {
        id,
        name,
        initial: name.slice(0, 1).toUpperCase(),
        color:
          character?.color?.trim() ||
          FALLBACK_CHARACTER_COLORS[index % FALLBACK_CHARACTER_COLORS.length],
      };
    });
}

export function useSceneBoardData(options: {
  projectDoc: LoroProjectDoc | null;
  episodeId: string;
  plateValue: Descendant[] | null;
  timeLabels: Record<string, string>;
  /** Bumps when Loro entities change (scene x/y, etc.). */
  docRevision?: number;
}) {
  const { projectDoc, episodeId, plateValue, timeLabels, docRevision } = options;

  const scenes = useMemo(() => {
    if (!projectDoc) return [];
    return orderScenesByPlate(
      projectDoc.listScenes(episodeId),
      plateValue,
    );
  }, [projectDoc, episodeId, plateValue, docRevision]);

  const characters = useMemo(
    () => projectDoc?.listCharacters() ?? [],
    [projectDoc, docRevision],
  );

  const characterIdsByName = useMemo(() => {
    const index: Record<string, string> = {};
    for (const character of characters) {
      const name = character.name?.trim().toLowerCase();
      if (name) index[name] = character.id;
    }
    return index;
  }, [characters]);

  const metrics = useMemo(() => {
    if (!projectDoc) return null;
    const root = projectDoc.getPlateRoot(episodeId);
    if (!root || typeof root !== "object") return null;
    const children = (root as { children?: unknown[] }).children;
    if (!Array.isArray(children) || children.length === 0) return null;
    return computeScriptMetricsFromPlateNodes(root, null, {
      characterIdsByName,
    });
  }, [projectDoc, episodeId, plateValue, characterIdsByName, docRevision]);

  const items: SceneBoardItem[] = useMemo(() => {
    return scenes.map((scene, index) => {
      const metric = metrics?.sceneMetricsById[scene.id];
      const name = scene.name?.trim() || `Scene ${index + 1}`;
      const timeShort = formatTimeShort(scene.timeOfDay, timeLabels);

      return {
        scene,
        index,
        position: sceneBoardPosition(scene, index),
        headerCaption: sceneBoardHeaderCaption(name, index, timeShort),
        metaLine: sceneBoardMetaLine(scene, index, timeShort),
        timeShortLabel: timeShort,
        characterCount: metric?.characterCount ?? 0,
        propCount: 0,
        locationCount: scene.locationId ? 1 : 0,
        dialogueCount: metric?.dialogueCount ?? 0,
        lineCount: metric?.totalLines ?? 0,
        pageEighthsLabel: metric?.eighths ? `${metric.eighths}/8` : "-",
        characterBadges: sceneCharacterBadges(metric, characters),
      };
    });
  }, [scenes, metrics, timeLabels, characters, docRevision]);

  return { scenes, items, metrics };
}
