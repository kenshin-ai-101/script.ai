import type { Descendant } from "slate";

import { extractPlateText } from "../script/plate-text";
import { createSceneId, isSceneId } from "./ids";
import type { LoroProjectDoc } from "./project-doc";
import {
  LOCATION_TYPE,
  TIME_OF_DAY,
  type LoroScene,
  type LocationType,
  type TimeOfDay,
} from "./schema";
import { parseSceneHeading } from "../script/scene-heading";

const DEFAULT_SCENE_LOCATION_NAME = "location";

type SceneHeadingElement = Descendant & {
  type: "scene_heading";
  sceneId?: string;
  locationId?: string;
  locationType?: string;
  timeOfDay?: string;
  children: Descendant[];
};

function isSceneHeading(node: Descendant): node is SceneHeadingElement {
  return "type" in node && node.type === "scene_heading";
}

function isTipsNode(node: Descendant): boolean {
  return "type" in node && node.type === "tips";
}

function isEmptyAction(node: Descendant): boolean {
  return "type" in node && node.type === "action" && !extractPlateText(node).trim();
}

/** Empty template heading or unfilled "INT. location - DAY" without a bound location. */
export function isPlaceholderSceneHeading(node: Descendant): boolean {
  if (!isSceneHeading(node)) return false;
  if (node.locationId?.trim()) return false;

  const text = extractPlateText(node).trim();
  if (!text) return true;

  const parsed = parseSceneHeading(text);
  if (parsed.locationName === "—") return true;

  const normalized = text.replace(/\s+/g, " ").trim();
  const isDefaultLocationName =
    parsed.locationName.toLowerCase() === DEFAULT_SCENE_LOCATION_NAME;
  const isDefaultHeading =
    /^(INT\.?|EXT\.?|INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\/E)\s+location\s*[-–—]\s*DAY$/i.test(
      normalized,
    );
  return isDefaultLocationName && isDefaultHeading;
}

/**
 * Remove legacy empty scene_heading (+ trailing empty action blocks) left from
 * the old default plate template so they do not become "Scene 1" on the board.
 */
export function stripLeadingPlaceholderScriptBlocks(
  nodes: Descendant[],
): Descendant[] {
  const head: Descendant[] = [];
  let index = 0;

  while (index < nodes.length && isTipsNode(nodes[index]!)) {
    head.push(nodes[index]!);
    index += 1;
  }

  while (index < nodes.length) {
    const node = nodes[index]!;
    if (!isSceneHeading(node) || !isPlaceholderSceneHeading(node)) break;
    index += 1;
    while (index < nodes.length && isEmptyAction(nodes[index]!)) {
      index += 1;
    }
  }

  const tail = nodes.slice(index);
  if (head.length === 0 && tail.length === 0) {
    return [{ type: "action", children: [{ text: "" }] } as Descendant];
  }
  if (tail.length === 0) {
    return [...head, { type: "action", children: [{ text: "" }] } as Descendant];
  }
  return [...head, ...tail];
}

function normalizeLocationType(raw: string): LocationType {
  const t = raw.toUpperCase().replace(/\./g, "").replace(/\s/g, "");
  if (t.includes("EXT") && t.includes("INT")) {
    if (t.startsWith("EXT")) return LOCATION_TYPE.EXT_INT;
    return LOCATION_TYPE.INT_EXT;
  }
  if (t.startsWith("EXT")) return LOCATION_TYPE.EXT;
  return LOCATION_TYPE.INT;
}

function normalizeTimeOfDay(raw: string): TimeOfDay {
  const normalized = raw.toUpperCase().replace(/_/g, " ");
  if (Object.values(TIME_OF_DAY).includes(normalized as TimeOfDay)) {
    return normalized as TimeOfDay;
  }
  return TIME_OF_DAY.DAY;
}

/** Sync Loro `scenes` map from Slate plate and attach `sceneId` on headings. */
export function syncScenesFromPlate(
  doc: LoroProjectDoc,
  nodes: Descendant[],
  episodeId: string,
): Descendant[] {
  const sanitized = stripLeadingPlaceholderScriptBlocks(nodes);
  const existing = doc.listScenes(episodeId);
  const existingById = new Map(existing.map((s) => [s.id, s]));
  const existingByOrder = [...existing].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0),
  );
  const usedIds = new Set<string>();
  let order = 0;

  const nextNodes = sanitized.map((node) => {
    if (!isSceneHeading(node)) return node;
    if (isPlaceholderSceneHeading(node)) {
      const { sceneId: _unused, ...rest } = node;
      return rest as Descendant;
    }

    const heading = extractPlateText(node).trim();
    const parsed = parseSceneHeading(heading);
    const sceneName =
      parsed.locationName === "—"
        ? DEFAULT_SCENE_LOCATION_NAME
        : parsed.locationName;
    const locationType = node.locationType
      ? normalizeLocationType(node.locationType)
      : normalizeLocationType(parsed.locationType);
    const timeOfDay = node.timeOfDay
      ? normalizeTimeOfDay(node.timeOfDay)
      : normalizeTimeOfDay(parsed.timeOfDay);
    let sceneId = node.sceneId;
    let existingScene = sceneId ? existingById.get(sceneId) : undefined;
    if (!existingScene) {
      const reusable = existingByOrder[order];
      if (reusable && !usedIds.has(reusable.id)) {
        sceneId = reusable.id;
        existingScene = reusable;
      }
    }
    if (sceneId && isSceneId(sceneId) && !usedIds.has(sceneId)) {
      usedIds.add(sceneId);
      doc.upsertScene(episodeId, {
        ...existingScene,
        id: sceneId,
        name: sceneName,
        order,
        ...(node.locationId ? { locationId: node.locationId } : {}),
        locationType,
        timeOfDay,
      });
    } else {
      sceneId = createSceneId([...existingById.keys(), ...usedIds]);
      usedIds.add(sceneId);
      doc.upsertScene(episodeId, {
        ...existingScene,
        id: sceneId,
        name: sceneName,
        order,
        ...(node.locationId ? { locationId: node.locationId } : {}),
        locationType,
        timeOfDay,
      });
    }
    order += 1;
    return { ...node, sceneId };
  });

  for (const scene of existing) {
    if (!usedIds.has(scene.id)) {
      doc.deleteScene(episodeId, scene.id);
    }
  }

  return nextNodes;
}

/** Remove a scene heading and all blocks until the next heading. */
export function removeSceneFromPlate(
  nodes: Descendant[],
  sceneId: string,
): Descendant[] {
  const result: Descendant[] = [];
  let skipping = false;
  for (const node of nodes) {
    if (isSceneHeading(node)) {
      if (node.sceneId === sceneId) {
        skipping = true;
        continue;
      }
      skipping = false;
    }
    if (!skipping) result.push(node);
  }
  return result;
}

export function sceneHeadingText(scene: LoroScene, fallbackIndex: number) {
  const type = scene.locationType ?? LOCATION_TYPE.INT;
  const prefix =
    type === LOCATION_TYPE.EXT
      ? "EXT."
      : type === LOCATION_TYPE.INT_EXT
        ? "INT./EXT."
        : type === LOCATION_TYPE.EXT_INT
          ? "EXT./INT."
          : "INT.";
  const tod = scene.timeOfDay ?? TIME_OF_DAY.DAY;
  const name = scene.name?.trim() || `Scene ${fallbackIndex + 1}`;
  return `${prefix} ${name} - ${tod}`;
}
