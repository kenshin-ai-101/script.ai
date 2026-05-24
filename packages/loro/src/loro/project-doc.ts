import { LoroDoc, LoroList, LoroMap, LoroText } from "loro-crdt";
import type { Descendant } from "slate";

import {
  migrateDocForProductionInterop,
  PRODUCTION_DEFAULT_EPISODE_ID,
} from "./doc-migrate";
import {
  readPlateJsonFromEpisode,
  writePlateRootToEpisode,
} from "./plate-container";
import {
  plateToSlateValue,
  slateValueToPlateRoot,
} from "../script/plate-serializer";
import { plainTextToPlateRoot } from "../script/plate-text";
import { createLoroId } from "./ids";
import {
  LORO_EPISODE,
  LORO_META,
  LORO_PROJECT,
  LORO_ROOT_EPISODES,
  LORO_ROOT_PROJECT,
  LORO_SCHEMA_VERSION,
  type LoroBeat,
  type LoroCharacter,
  type LoroCharacterRelation,
  type LoroEpisodeSummary,
  type LoroLocation,
  type LoroLocationGroup,
  type LoroProp,
  type LoroScene,
  type LoroShot,
  type ProjectCoverMeta,
} from "./schema";

function asMap(value: unknown): LoroMap | null {
  if (value && typeof value === "object" && "set" in value) {
    return value as LoroMap;
  }
  return null;
}

function asText(value: unknown): LoroText | null {
  if (value && typeof value === "object" && "insert" in value && "delete" in value) {
    return value as LoroText;
  }
  return null;
}

function setLoroTextContent(text: LoroText, content: string) {
  const len = text.length;
  if (len > 0) text.delete(0, len);
  if (content.length > 0) text.insert(0, content);
}

function readMapEntity<T extends Record<string, unknown>>(
  map: LoroMap,
  fields: (keyof T)[],
): T {
  const out = {} as T;
  for (const field of fields) {
    const key = field as string;
    const v = map.get(key);
    if (v !== undefined) (out as Record<string, unknown>)[key] = v;
  }
  return out;
}

function writeMapEntity(map: LoroMap, entity: Record<string, unknown>) {
  for (const [key, value] of Object.entries(entity)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "object") continue;
    map.set(key, value as string | number | boolean);
  }
}

function ensureEpisodeContainers(episode: LoroMap) {
  if (!episode.get(LORO_EPISODE.BEATS)) {
    episode.setContainer(LORO_EPISODE.BEATS, new LoroMap());
  }
  if (!episode.get(LORO_EPISODE.BEATS_ORDER)) {
    episode.setContainer(LORO_EPISODE.BEATS_ORDER, new LoroList());
  }
  if (!episode.get(LORO_EPISODE.SCENES)) {
    episode.setContainer(LORO_EPISODE.SCENES, new LoroMap());
  }
  if (!episode.get(LORO_EPISODE.STORYBOARD_DATA)) {
    episode.setContainer(LORO_EPISODE.STORYBOARD_DATA, new LoroMap());
  }
  if (!episode.get(LORO_EPISODE.STORY_OUTLINE)) {
    episode.setContainer(LORO_EPISODE.STORY_OUTLINE, new LoroText());
  }
}

function createEpisodeMap(id: string, title: string, order: number) {
  const episode = new LoroMap();
  episode.set(LORO_EPISODE.ID, id);
  episode.set(LORO_EPISODE.TITLE, title);
  episode.set(LORO_EPISODE.ORDER, order);
  episode.set(LORO_EPISODE.DURATION, 0);
  ensureEpisodeContainers(episode);
  return episode;
}

function findEpisodeMap(episodes: LoroList, episodeId: string) {
  for (let i = 0; i < episodes.length; i++) {
    const item = episodes.get(i);
    const map = asMap(item);
    if (map?.get(LORO_EPISODE.ID) === episodeId) return map;
  }
  return null;
}

export class LoroProjectDoc {
  constructor(readonly doc: LoroDoc) {}

  static fromDoc(doc: LoroDoc, defaultEpisodeId = PRODUCTION_DEFAULT_EPISODE_ID) {
    const wrapper = new LoroProjectDoc(doc);
    wrapper.ensureInitialized(defaultEpisodeId);
    migrateDocForProductionInterop(doc);
    return wrapper;
  }

  ensureInitialized(defaultEpisodeId: string) {
    const project = this.doc.getMap(LORO_ROOT_PROJECT);

    for (const key of [
      LORO_PROJECT.CHARACTERS,
      LORO_PROJECT.LOCATIONS,
      LORO_PROJECT.PROPS,
      LORO_PROJECT.META,
      LORO_PROJECT.LOCATION_GROUPS,
      LORO_PROJECT.CHARACTER_RELATIONS,
    ]) {
      if (!project.get(key)) project.setContainer(key, new LoroMap());
    }

    const meta = asMap(project.get(LORO_PROJECT.META))!;
    if (!meta.get(LORO_META.SCHEMA_VERSION)) {
      meta.set(LORO_META.SCHEMA_VERSION, LORO_SCHEMA_VERSION);
    }
    if (!meta.get(LORO_META.CREATED_AT)) {
      meta.set(LORO_META.CREATED_AT, new Date().toISOString());
    }
    if (!meta.get(LORO_META.PROJECT_TYPE)) {
      meta.set(LORO_META.PROJECT_TYPE, "film");
    }
    if (!meta.get(LORO_META.PROJECT_DURATION)) {
      meta.set(LORO_META.PROJECT_DURATION, 120);
    }

    const episodes = this.doc.getList(LORO_ROOT_EPISODES);
    if (episodes.length === 0) {
      const ep = createEpisodeMap(defaultEpisodeId, "Episode 1", 0);
      episodes.insertContainer(0, ep);
      asMap(project.get(LORO_PROJECT.META))?.set(
        LORO_META.ACTIVE_EPISODE_ID,
        defaultEpisodeId,
      );
    } else if (!meta.get(LORO_META.ACTIVE_EPISODE_ID)) {
      const first = asMap(episodes.get(0));
      const id = first?.get(LORO_EPISODE.ID);
      if (typeof id === "string") {
        meta.set(LORO_META.ACTIVE_EPISODE_ID, id);
      }
    }
  }

  getActiveEpisodeId() {
    const meta = this.getMetaMap();
    const metaId = meta.get(LORO_META.ACTIVE_EPISODE_ID);
    if (typeof metaId === "string" && metaId.length > 0) return metaId;
    const rootJson = this.doc.toJSON() as { activeEpisodeId?: string };
    const rootId = rootJson.activeEpisodeId;
    if (typeof rootId === "string" && rootId.length > 0) {
      return rootId === "ep_1" ? PRODUCTION_DEFAULT_EPISODE_ID : rootId;
    }
    return PRODUCTION_DEFAULT_EPISODE_ID;
  }

  setActiveEpisodeId(episodeId: string) {
    this.getMetaMap().set(LORO_META.ACTIVE_EPISODE_ID, episodeId);
  }

  listEpisodes(): LoroEpisodeSummary[] {
    const episodes = this.doc.getList(LORO_ROOT_EPISODES);
    const out: LoroEpisodeSummary[] = [];
    for (let i = 0; i < episodes.length; i++) {
      const map = asMap(episodes.get(i));
      if (!map) continue;
      out.push({
        id: String(map.get(LORO_EPISODE.ID) ?? `ep_${i}`),
        title: String(map.get(LORO_EPISODE.TITLE) ?? "Episode"),
        order: Number(map.get(LORO_EPISODE.ORDER) ?? i),
        duration: Number(map.get(LORO_EPISODE.DURATION) ?? 0),
      });
    }
    return out.sort((a, b) => a.order - b.order);
  }

  getEpisodeMap(episodeId: string) {
    const episodes = this.doc.getList(LORO_ROOT_EPISODES);
    const found = findEpisodeMap(episodes, episodeId);
    if (found) return found;
    const ep = createEpisodeMap(episodeId, "Episode", episodes.length);
    episodes.insertContainer(episodes.length, ep);
    return ep;
  }

  getMetaMap() {
    const project = this.doc.getMap(LORO_ROOT_PROJECT);
    return asMap(project.get(LORO_PROJECT.META))!;
  }

  getCoverMeta(): ProjectCoverMeta {
    const meta = this.getMetaMap();
    return {
      projectTitle: str(meta.get(LORO_META.PROJECT_TITLE)),
      projectDescription: str(meta.get(LORO_META.PROJECT_DESCRIPTION)),
      projectAuthor: str(meta.get(LORO_META.PROJECT_AUTHOR)),
      projectGenre: str(meta.get(LORO_META.PROJECT_GENRE)),
      projectSynopsis: str(meta.get(LORO_META.PROJECT_SYNOPSIS)),
      coverDate: str(meta.get(LORO_META.COVER_DATE)),
      coverContact: str(meta.get(LORO_META.COVER_CONTACT)),
      coverDraftInfo: str(meta.get(LORO_META.COVER_DRAFT_INFO)),
    };
  }

  updateCoverMeta(patch: ProjectCoverMeta) {
    const meta = this.getMetaMap();
    const entries: [string, string | undefined][] = [
      [LORO_META.PROJECT_TITLE, patch.projectTitle],
      [LORO_META.PROJECT_DESCRIPTION, patch.projectDescription],
      [LORO_META.PROJECT_AUTHOR, patch.projectAuthor],
      [LORO_META.PROJECT_GENRE, patch.projectGenre],
      [LORO_META.PROJECT_SYNOPSIS, patch.projectSynopsis],
      [LORO_META.COVER_DATE, patch.coverDate],
      [LORO_META.COVER_CONTACT, patch.coverContact],
      [LORO_META.COVER_DRAFT_INFO, patch.coverDraftInfo],
    ];
    for (const [key, value] of entries) {
      if (value === undefined) continue;
      meta.set(key, value);
    }
    meta.set(LORO_META.UPDATED_AT, new Date().toISOString());
  }

  getPlateValue(episodeId: string): Descendant[] {
    const episode = this.getEpisodeMap(episodeId);
    const plate = readPlateJsonFromEpisode(episode);
    if (plate) return plateToSlateValue(plate);
    return plateToSlateValue(plainTextToPlateRoot(""));
  }

  getPlateRoot(episodeId: string) {
    const episode = this.getEpisodeMap(episodeId);
    return readPlateJsonFromEpisode(episode) ?? plainTextToPlateRoot("");
  }

  setPlateValue(episodeId: string, nodes: Descendant[]) {
    this.setPlateRoot(episodeId, slateValueToPlateRoot(nodes));
  }

  setPlateRoot(episodeId: string, plate: unknown) {
    const episode = this.getEpisodeMap(episodeId);
    writePlateRootToEpisode(episode, plate);
    this.getMetaMap().set(LORO_META.UPDATED_AT, new Date().toISOString());
  }

  private entityMap(projectKey: string) {
    const project = this.doc.getMap(LORO_ROOT_PROJECT);
    return asMap(project.get(projectKey))!;
  }

  listScenes(episodeId: string): LoroScene[] {
    const episode = this.getEpisodeMap(episodeId);
    const scenes = asMap(episode.get(LORO_EPISODE.SCENES));
    if (!scenes) return [];
    const json = scenes.toJSON() as Record<string, unknown>;
    return Object.keys(json)
      .map((id) => {
        const raw = scenes.get(id);
        const map = asMap(raw);
        if (!map) return null;
        return readMapEntity<LoroScene>(map, [
          "id",
          "name",
          "locationId",
          "locationType",
          "timeOfDay",
          "description",
          "artRequirements",
          "stillImage",
          "x",
          "y",
        ]);
      })
      .filter((s): s is LoroScene => s != null && Boolean(s.id));
  }

  upsertScene(episodeId: string, scene: LoroScene) {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const scenes = asMap(episode.get(LORO_EPISODE.SCENES))!;
    let entry = asMap(scenes.get(scene.id));
    if (!entry) {
      entry = scenes.setContainer(scene.id, new LoroMap());
    }
    writeMapEntity(entry, { ...scene, id: scene.id });
  }

  deleteScene(episodeId: string, sceneId: string) {
    const episode = this.getEpisodeMap(episodeId);
    const scenes = asMap(episode.get(LORO_EPISODE.SCENES));
    scenes?.delete(sceneId);
  }

  listBeats(episodeId: string): LoroBeat[] {
    const episode = this.getEpisodeMap(episodeId);
    const beats = asMap(episode.get(LORO_EPISODE.BEATS));
    const order = asList(episode.get(LORO_EPISODE.BEATS_ORDER));
    if (!beats) return [];
    const ids =
      order?.toJSON?.() ??
      (beats.toJSON() ? Object.keys(beats.toJSON() as object) : []);
    const list = Array.isArray(ids) ? (ids as string[]) : [];
    const fromOrder = list
      .map((id) => {
        const map = asMap(beats.get(id));
        if (!map) return null;
        return readMapEntity<LoroBeat>(map, [
          "id",
          "name",
          "description",
          "startTime",
          "endTime",
          "color",
        ]);
      })
      .filter((b): b is LoroBeat => b != null);
    if (fromOrder.length > 0) return fromOrder;
    const json = beats.toJSON() as Record<string, unknown>;
    return Object.keys(json)
      .map((id) => {
        const map = asMap(beats.get(id));
        if (!map) return null;
        return readMapEntity<LoroBeat>(map, [
          "id",
          "name",
          "description",
          "startTime",
          "endTime",
          "color",
        ]);
      })
      .filter((b): b is LoroBeat => b != null);
  }

  addBeat(episodeId: string, input?: Partial<LoroBeat>) {
    const id = input?.id ?? createLoroId("beat");
    const beat: LoroBeat = {
      id,
      name: input?.name ?? "New beat",
      description: input?.description,
      startTime: input?.startTime ?? 0,
      endTime: input?.endTime ?? 10,
      color: input?.color,
    };
    this.upsertBeat(episodeId, beat);
    const episode = this.getEpisodeMap(episodeId);
    const order = asList(episode.get(LORO_EPISODE.BEATS_ORDER));
    if (order && !orderContains(order, id)) {
      order.push(id);
    }
    return beat;
  }

  upsertBeat(episodeId: string, beat: LoroBeat) {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const beats = asMap(episode.get(LORO_EPISODE.BEATS))!;
    let entry = asMap(beats.get(beat.id));
    if (!entry) entry = beats.setContainer(beat.id, new LoroMap());
    writeMapEntity(entry, { ...beat, id: beat.id });
  }

  deleteBeat(episodeId: string, beatId: string) {
    const episode = this.getEpisodeMap(episodeId);
    asMap(episode.get(LORO_EPISODE.BEATS))?.delete(beatId);
    const order = asList(episode.get(LORO_EPISODE.BEATS_ORDER));
    if (order) removeFromList(order, beatId);
  }

  getStoryOutline(episodeId: string): string {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const outline = asText(episode.get(LORO_EPISODE.STORY_OUTLINE));
    return outline?.toString() ?? "";
  }

  setStoryOutline(episodeId: string, text: string) {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    let outline = asText(episode.get(LORO_EPISODE.STORY_OUTLINE));
    if (!outline) {
      outline = episode.setContainer(LORO_EPISODE.STORY_OUTLINE, new LoroText());
    }
    setLoroTextContent(outline, text);
    this.getMetaMap().set(LORO_META.UPDATED_AT, new Date().toISOString());
  }

  /** Replace beat display order (ids must exist in BEATS map). */
  setBeatsOrder(episodeId: string, beatIds: string[]) {
    const episode = this.getEpisodeMap(episodeId);
    const order = asList(episode.get(LORO_EPISODE.BEATS_ORDER));
    if (!order) return;
    while (order.length > 0) {
      order.delete(0, 1);
    }
    for (const id of beatIds) {
      order.push(id);
    }
  }

  listCharacters(): LoroCharacter[] {
    return listEntities<LoroCharacter>(
      this.entityMap(LORO_PROJECT.CHARACTERS),
      [
        "id",
        "name",
        "gender",
        "avatar",
        "occupation",
        "age",
        "bio",
        "color",
        "imageNote",
        "x",
        "y",
      ],
    );
  }

  addCharacter(input?: Partial<LoroCharacter>) {
    const character: LoroCharacter = {
      id: input?.id?.trim() ? input.id.trim() : createLoroId("char"),
      name: input?.name ?? "",
      gender: input?.gender,
      avatar: input?.avatar,
      occupation: input?.occupation,
      age: input?.age,
      bio: input?.bio,
      color: input?.color,
      imageNote: input?.imageNote,
      x: input?.x,
      y: input?.y,
    };
    this.upsertCharacter(character);
    return character;
  }

  upsertCharacter(character: LoroCharacter) {
    upsertEntity(this.entityMap(LORO_PROJECT.CHARACTERS), character.id, character);
  }

  deleteCharacter(id: string) {
    this.entityMap(LORO_PROJECT.CHARACTERS).delete(id);
  }

  listCharacterRelations(): LoroCharacterRelation[] {
    return listEntities<LoroCharacterRelation>(
      this.entityMap(LORO_PROJECT.CHARACTER_RELATIONS),
      [
        "id",
        "source",
        "target",
        "sourceToTarget",
        "targetToSource",
        "description",
      ],
    );
  }

  upsertCharacterRelation(relation: LoroCharacterRelation) {
    upsertEntity(
      this.entityMap(LORO_PROJECT.CHARACTER_RELATIONS),
      relation.id,
      relation,
    );
  }

  deleteCharacterRelation(id: string) {
    this.entityMap(LORO_PROJECT.CHARACTER_RELATIONS).delete(id);
  }

  listLocations(): LoroLocation[] {
    return listEntities<LoroLocation>(
      this.entityMap(LORO_PROJECT.LOCATIONS),
      [
        "id",
        "name",
        "description",
        "address",
        "scoutingImage",
        "scoutStatus",
        "contactName",
        "contactPhone",
        "contactEmail",
        "rentalFeePerDay",
        "deposit",
        "currency",
        "availabilityStart",
        "availabilityEnd",
        "preferredHours",
        "notes",
        "groupId",
        "x",
        "y",
      ],
    );
  }

  addLocation(input?: Partial<LoroLocation>) {
    const location: LoroLocation = {
      id: input?.id ?? createLoroId("loc"),
      name: input?.name ?? "New location",
      scoutStatus: input?.scoutStatus ?? "pending",
      ...input,
    };
    this.upsertLocation(location);
    return location;
  }

  upsertLocation(location: LoroLocation) {
    upsertEntity(this.entityMap(LORO_PROJECT.LOCATIONS), location.id, location);
  }

  deleteLocation(id: string) {
    this.entityMap(LORO_PROJECT.LOCATIONS).delete(id);
  }

  listLocationGroups(): LoroLocationGroup[] {
    return listEntities<LoroLocationGroup>(
      this.entityMap(LORO_PROJECT.LOCATION_GROUPS),
      ["id", "name", "description", "color", "x", "y"],
    );
  }

  addLocationGroup(input?: Partial<LoroLocationGroup>) {
    const group: LoroLocationGroup = {
      id: input?.id ?? createLoroId("locgrp"),
      name: input?.name ?? "New group",
      color: input?.color ?? "#526c4b",
      description: input?.description,
      ...input,
    };
    this.upsertLocationGroup(group);
    return group;
  }

  upsertLocationGroup(group: LoroLocationGroup) {
    upsertEntity(
      this.entityMap(LORO_PROJECT.LOCATION_GROUPS),
      group.id,
      group,
    );
  }

  deleteLocationGroup(id: string) {
    for (const location of this.listLocations()) {
      if (location.groupId === id) {
        this.upsertLocation({ ...location, groupId: undefined });
      }
    }
    this.entityMap(LORO_PROJECT.LOCATION_GROUPS).delete(id);
  }

  listProps(): LoroProp[] {
    return listEntities<LoroProp>(
      this.entityMap(LORO_PROJECT.PROPS),
      ["id", "name", "category", "description", "color", "imageNote"],
    );
  }

  addProp(input?: Partial<LoroProp>) {
    const prop: LoroProp = {
      id: input?.id?.trim() ? input.id.trim() : createLoroId("prop"),
      name: input?.name ?? "",
      category: input?.category,
      description: input?.description,
      color: input?.color,
      imageNote: input?.imageNote,
    };
    this.upsertProp(prop);
    return prop;
  }

  upsertProp(prop: LoroProp) {
    upsertEntity(this.entityMap(LORO_PROJECT.PROPS), prop.id, prop);
  }

  deleteProp(id: string) {
    this.entityMap(LORO_PROJECT.PROPS).delete(id);
  }

  listShots(episodeId: string): LoroShot[] {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const shots = asMap(episode.get(LORO_EPISODE.STORYBOARD_DATA));
    if (!shots) return [];
    const json = shots.toJSON() as Record<string, unknown>;
    return Object.keys(json)
      .map((id) => {
        const map = asMap(shots.get(id));
        if (!map) return null;
        return readMapEntity<LoroShot>(map, [
          "id",
          "sceneId",
          "order",
          "shotNumber",
          "size",
          "angle",
          "movement",
          "lens",
          "duration",
          "description",
          "storyboardImage",
          "sketchPathsJson",
        ]);
      })
      .filter((shot): shot is LoroShot => shot != null && Boolean(shot.id))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  addShot(episodeId: string, input?: Partial<LoroShot>) {
    const scenes = this.listScenes(episodeId);
    const sceneId = input?.sceneId ?? scenes[0]?.id;
    if (!sceneId) {
      throw new Error("Add at least one scene before creating shots.");
    }
    const existing = this.listShots(episodeId).filter((s) => s.sceneId === sceneId);
    const id = input?.id ?? createLoroId("shot");
    const shot: LoroShot = {
      id,
      sceneId,
      order: input?.order ?? existing.length,
      shotNumber: input?.shotNumber ?? String(existing.length + 1).padStart(2, "0"),
      size: input?.size,
      angle: input?.angle,
      movement: input?.movement,
      lens: input?.lens,
      duration: input?.duration,
      description: input?.description,
      storyboardImage: input?.storyboardImage,
      sketchPathsJson: input?.sketchPathsJson,
    };
    this.upsertShot(episodeId, shot);
    return shot;
  }

  upsertShot(episodeId: string, shot: LoroShot) {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const shots = asMap(episode.get(LORO_EPISODE.STORYBOARD_DATA))!;
    let entry = asMap(shots.get(shot.id));
    if (!entry) entry = shots.setContainer(shot.id, new LoroMap());
    writeMapEntity(entry, { ...shot, id: shot.id });
  }

  deleteShot(episodeId: string, shotId: string) {
    const episode = this.getEpisodeMap(episodeId);
    asMap(episode.get(LORO_EPISODE.STORYBOARD_DATA))?.delete(shotId);
  }
}

function str(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

function asList(value: unknown): LoroList | null {
  if (value && typeof value === "object" && "length" in value) {
    return value as LoroList;
  }
  return null;
}

function listEntities<T extends { id: string }>(
  map: LoroMap,
  fields: (keyof T)[],
): T[] {
  const json = map.toJSON() as Record<string, unknown>;
  return Object.keys(json)
    .map((id) => {
      const entry = asMap(map.get(id));
      if (!entry) return null;
      return readMapEntity<T>(entry, fields);
    })
    .filter((e): e is T => e != null && Boolean(e.id));
}

function upsertEntity(
  map: LoroMap,
  id: string,
  entity: Record<string, unknown>,
) {
  let entry = asMap(map.get(id));
  if (!entry) entry = map.setContainer(id, new LoroMap());
  writeMapEntity(entry, { ...entity, id });
}

function orderContains(list: LoroList, id: string) {
  for (let i = 0; i < list.length; i++) {
    if (list.get(i) === id) return true;
  }
  return false;
}

function removeFromList(list: LoroList, id: string) {
  for (let i = 0; i < list.length; i++) {
    if (list.get(i) === id) {
      list.delete(i, 1);
      return;
    }
  }
}
