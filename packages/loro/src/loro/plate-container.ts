import { LoroList, LoroMap, type LoroMap as LoroMapType } from "loro-crdt";

import { LORO_EPISODE } from "./schema";

type PlateNode = Record<string, unknown>;

const DIRECT_SCALAR_NODE_KEYS = ["key", "value", "tipType"] as const;

/** Read Plate root JSON from production `plateScript` container or legacy `plateScriptJson`. */
export function readPlateJsonFromEpisode(episode: LoroMapType): unknown {
  const container = episode.get(LORO_EPISODE.PLATE_SCRIPT);
  if (container && typeof container === "object" && "toJSON" in container) {
    try {
      return (container as { toJSON: () => unknown }).toJSON();
    } catch {
      /* fall through */
    }
  }

  const jsonRaw = episode.get(LORO_EPISODE.PLATE_SCRIPT_JSON);
  if (typeof jsonRaw === "string" && jsonRaw.length > 0) {
    try {
      return JSON.parse(jsonRaw) as unknown;
    } catch {
      return null;
    }
  }
  return null;
}

function writePlateNode(target: LoroMapType, node: PlateNode) {
  if (!node || typeof node !== "object") return;

  if (typeof node.type === "string") {
    target.set("type", node.type);
  }

  for (const key of DIRECT_SCALAR_NODE_KEYS) {
    const value = node[key];
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      target.set(key, value);
    }
  }

  const attributes = node.attributes ?? node.attrs;
  if (attributes && typeof attributes === "object") {
    const attrs = target.setContainer("attributes", new LoroMap());
    for (const [key, value] of Object.entries(
      attributes as Record<string, unknown>,
    )) {
      if (value === undefined || value === null) continue;
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
        attrs.set(key, value);
      }
    }
  }

  if (typeof node.text === "string") {
    target.set("text", node.text);
    return;
  }

  const children = node.children;
  if (!Array.isArray(children)) return;

  const list = target.setContainer("children", new LoroList());
  for (let index = 0; index < children.length; index++) {
    const child = children[index] as PlateNode;
    if (child && typeof child.text === "string" && !child.type) {
      const leaf = list.insertContainer(index, new LoroMap());
      leaf.set("text", child.text);
      continue;
    }
    const childMap = list.insertContainer(index, new LoroMap());
    writePlateNode(childMap, child);
  }
}

/** Write Plate root into production `plateScript` Loro container (drops legacy JSON key). */
export function writePlateRootToEpisode(episode: LoroMapType, plate: unknown) {
  try {
    episode.delete(LORO_EPISODE.PLATE_SCRIPT_JSON);
  } catch {
    /* key may be absent */
  }
  try {
    episode.delete(LORO_EPISODE.PLATE_SCRIPT);
  } catch {
    /* key may be absent */
  }

  const root =
    plate && typeof plate === "object" && !Array.isArray(plate)
      ? (plate as PlateNode)
      : { type: "root", children: [] };

  const plateMap = episode.setContainer(LORO_EPISODE.PLATE_SCRIPT, new LoroMap());
  writePlateNode(plateMap, root);
}

/** One-time upgrade: copy `plateScriptJson` string into `plateScript` container. */
export function migratePlateJsonToContainer(episode: LoroMapType) {
  const existing = episode.get(LORO_EPISODE.PLATE_SCRIPT);
  if (existing && typeof existing === "object" && "toJSON" in existing) {
    return;
  }

  const jsonRaw = episode.get(LORO_EPISODE.PLATE_SCRIPT_JSON);
  if (typeof jsonRaw !== "string" || !jsonRaw.length) return;

  try {
    const parsed = JSON.parse(jsonRaw) as unknown;
    writePlateRootToEpisode(episode, parsed);
  } catch {
    /* ignore invalid json */
  }
}
