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

type SceneHeadingElement = Descendant & {
  type: "scene_heading";
  sceneId?: string;
  locationId?: string;
  children: Descendant[];
};

function isSceneHeading(node: Descendant): node is SceneHeadingElement {
  return "type" in node && node.type === "scene_heading";
}

function normalizeLocationType(raw: string): LocationType {
  const t = raw.toUpperCase();
  if (t.includes("INT") && t.includes("EXT")) return LOCATION_TYPE.INT_EXT;
  if (t.startsWith("EXT")) return LOCATION_TYPE.EXT;
  return LOCATION_TYPE.INT;
}

function normalizeTimeOfDay(raw: string): TimeOfDay {
  const key = raw.toUpperCase() as TimeOfDay;
  if (key in TIME_OF_DAY) return key;
  return TIME_OF_DAY.DAY;
}

/** Sync Loro `scenes` map from Slate plate and attach `sceneId` on headings. */
export function syncScenesFromPlate(
  doc: LoroProjectDoc,
  nodes: Descendant[],
  episodeId: string,
): Descendant[] {
  const existing = doc.listScenes(episodeId);
  const existingById = new Map(existing.map((s) => [s.id, s]));
  const usedIds = new Set<string>();
  let order = 0;

  const nextNodes = nodes.map((node) => {
    if (!isSceneHeading(node)) return node;
    const heading = extractPlateText(node).trim() || `Scene ${order + 1}`;
    const parsed = parseSceneHeading(heading);
    let sceneId = node.sceneId;
    const existingScene = sceneId ? existingById.get(sceneId) : undefined;
    if (sceneId && isSceneId(sceneId) && !usedIds.has(sceneId)) {
      usedIds.add(sceneId);
      doc.upsertScene(episodeId, {
        ...existingScene,
        id: sceneId,
        name: parsed.locationName === "—" ? heading : parsed.locationName,
        order,
        ...(node.locationId ? { locationId: node.locationId } : {}),
        locationType: normalizeLocationType(parsed.locationType),
        timeOfDay: normalizeTimeOfDay(parsed.timeOfDay),
      });
    } else {
      sceneId = createSceneId([...existingById.keys(), ...usedIds]);
      usedIds.add(sceneId);
      doc.upsertScene(episodeId, {
        ...existingScene,
        id: sceneId,
        name: parsed.locationName === "—" ? heading : parsed.locationName,
        order,
        ...(node.locationId ? { locationId: node.locationId } : {}),
        locationType: normalizeLocationType(parsed.locationType),
        timeOfDay: normalizeTimeOfDay(parsed.timeOfDay),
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
        : "INT.";
  const tod = scene.timeOfDay ?? TIME_OF_DAY.DAY;
  const name = scene.name?.trim() || `Scene ${fallbackIndex + 1}`;
  return `${prefix} ${name} - ${tod}`;
}
