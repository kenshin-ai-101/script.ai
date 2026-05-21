import { LoroDoc, LoroList, LoroMap, LoroText } from "loro-crdt";

import { migratePlateJsonToContainer } from "@/lib/laper-loro/plate-container";
import {
  LORO_EPISODE,
  LORO_META,
  LORO_ROOT_EPISODES,
  LORO_ROOT_PROJECT,
  LORO_PROJECT,
} from "@/lib/laper-loro/schema";

const LEGACY_EPISODE_ID = "ep_1";
export const PRODUCTION_DEFAULT_EPISODE_ID = "ep_001";

const LEGACY_SCRIPT_MAP = "script";
const LEGACY_PLATE_KEY = "plateScript";

function asMap(value: unknown): LoroMap | null {
  if (value && typeof value === "object" && "set" in value) {
    return value as LoroMap;
  }
  return null;
}

function findEpisodeMap(episodes: LoroList, episodeId: string) {
  for (let index = 0; index < episodes.length; index++) {
    const map = asMap(episodes.get(index));
    if (map?.get(LORO_EPISODE.ID) === episodeId) return map;
  }
  return null;
}

function readHasPlate(episode: LoroMap) {
  if (episode.get(LORO_EPISODE.PLATE_SCRIPT)) return true;
  const json = episode.get(LORO_EPISODE.PLATE_SCRIPT_JSON);
  return typeof json === "string" && json.length > 0;
}

function migrateLegacyScriptMap(doc: LoroDoc, defaultEpisodeId: string) {
  const legacy = doc.getMap(LEGACY_SCRIPT_MAP);
  if (!legacy) return;

  const legacyPlate = legacy.get(LEGACY_PLATE_KEY);
  const project = doc.getMap(LORO_ROOT_PROJECT);
  const episodes = doc.getList(LORO_ROOT_EPISODES);
  let episode = findEpisodeMap(episodes, defaultEpisodeId);

  if (!episode) {
    episode = findEpisodeMap(episodes, LEGACY_EPISODE_ID);
  }

  if (!episode) {
    episode = new LoroMap();
    episode.set(LORO_EPISODE.ID, defaultEpisodeId);
    episode.set(LORO_EPISODE.TITLE, "Episode 1");
    episode.set(LORO_EPISODE.ORDER, 0);
    episode.set(LORO_EPISODE.DURATION, 0);
    episodes.insertContainer(episodes.length, episode);
  }

  if (legacyPlate != null && !readHasPlate(episode)) {
    const serialized =
      typeof legacyPlate === "string"
        ? legacyPlate
        : JSON.stringify(legacyPlate);
    episode.set(LORO_EPISODE.PLATE_SCRIPT_JSON, serialized);
  }

  try {
    const outline = legacy.get("storyOutline");
    if (outline && episode.get(LORO_EPISODE.STORY_OUTLINE) == null) {
      const text = episode.setContainer(LORO_EPISODE.STORY_OUTLINE, new LoroText());
      const content =
        typeof outline === "string" ? outline : String(outline ?? "");
      if (content) text.insert(0, content);
    }
  } catch {
    /* ignore */
  }

  const meta = asMap(project.get(LORO_PROJECT.META));
  meta?.set(LORO_META.ACTIVE_EPISODE_ID, defaultEpisodeId);
}

function normalizeEpisodeIds(doc: LoroDoc) {
  const episodes = doc.getList(LORO_ROOT_EPISODES);
  const legacy = findEpisodeMap(episodes, LEGACY_EPISODE_ID);
  const production = findEpisodeMap(episodes, PRODUCTION_DEFAULT_EPISODE_ID);

  if (legacy && !production) {
    legacy.set(LORO_EPISODE.ID, PRODUCTION_DEFAULT_EPISODE_ID);
  }
}

function syncRootActiveEpisodeId(doc: LoroDoc) {
  const project = doc.getMap(LORO_ROOT_PROJECT);
  const meta = asMap(project.get(LORO_PROJECT.META));
  const metaId = meta?.get(LORO_META.ACTIVE_EPISODE_ID);
  const rootJson = doc.toJSON() as { activeEpisodeId?: string };
  const rootId = rootJson.activeEpisodeId;

  const resolved =
    (typeof metaId === "string" && metaId) ||
    (typeof rootId === "string" && rootId) ||
    PRODUCTION_DEFAULT_EPISODE_ID;

  const normalized =
    resolved === LEGACY_EPISODE_ID ? PRODUCTION_DEFAULT_EPISODE_ID : resolved;

  meta?.set(LORO_META.ACTIVE_EPISODE_ID, normalized);
}

function migrateAllEpisodePlates(doc: LoroDoc) {
  const episodes = doc.getList(LORO_ROOT_EPISODES);
  for (let index = 0; index < episodes.length; index++) {
    const episode = asMap(episodes.get(index));
    if (episode) migratePlateJsonToContainer(episode);
  }
}

/** Align local snapshots with production Loro 2.0 layout. */
export function migrateDocForProductionInterop(doc: LoroDoc) {
  migrateLegacyScriptMap(doc, PRODUCTION_DEFAULT_EPISODE_ID);
  normalizeEpisodeIds(doc);
  migrateAllEpisodePlates(doc);
  syncRootActiveEpisodeId(doc);
}
