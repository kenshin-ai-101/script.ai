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
import { extractPlateText, createDefaultPlateRoot } from "../script/plate-text";
import { createLoroId } from "./ids";
import { normalizeBeatTiming } from "./beat-timing";
import { parseSceneHeading } from "../script/scene-heading";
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
  type LoroInspiration,
  type LoroInspirationCard,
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
  if (text.toString() === content) return;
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
    if (map.get(key) === value) continue;
    map.set(key, value as string | number | boolean);
  }
}

function stableJson(value: unknown): string {
  return JSON.stringify(sortJson(value));
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJson);
  }
  if (!value || typeof value !== "object") {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, child]) => [key, sortJson(child)]),
  );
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
  if (!episode.get(LORO_EPISODE.INSPIRATION_CARDS)) {
    episode.setContainer(LORO_EPISODE.INSPIRATION_CARDS, new LoroMap());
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
    if (this.getActiveEpisodeId() === episodeId) return;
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
    return plateToSlateValue(createDefaultPlateRoot());
  }

  getPlateRoot(episodeId: string) {
    const episode = this.getEpisodeMap(episodeId);
    return readPlateJsonFromEpisode(episode) ?? createDefaultPlateRoot();
  }

  setPlateValue(episodeId: string, nodes: Descendant[]) {
    this.setPlateRoot(episodeId, slateValueToPlateRoot(nodes));
  }

  setPlateRoot(episodeId: string, plate: unknown) {
    const episode = this.getEpisodeMap(episodeId);
    const current = readPlateJsonFromEpisode(episode);
    if (current && stableJson(current) === stableJson(plate)) {
      return;
    }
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
    const plateOrder = sceneOrderFromPlate(this.getPlateValue(episodeId));
    return Object.keys(json)
      .map((id, index) => {
        const raw = scenes.get(id);
        const map = asMap(raw);
        if (!map) return null;
        return {
          scene: readMapEntity<LoroScene>(map, [
            "id",
            "name",
            "order",
            "locationId",
            "locationType",
            "timeOfDay",
            "description",
            "artRequirements",
            "stillImage",
            "x",
            "y",
          ]),
          index,
        };
      })
      .filter((entry): entry is { scene: LoroScene; index: number } =>
        entry != null && Boolean(entry.scene.id),
      )
      .sort(
        (a, b) =>
          (plateOrder.get(a.scene.id) ??
            a.scene.order ??
            Number.MAX_SAFE_INTEGER) -
            (plateOrder.get(b.scene.id) ??
              b.scene.order ??
              Number.MAX_SAFE_INTEGER) ||
          a.index - b.index,
      )
      .map(({ scene }) => scene);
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

  addBeat(
    episodeId: string,
    input?: Partial<LoroBeat>,
    options?: { skipReconcile?: boolean },
  ) {
    const id = input?.id ?? createLoroId("beat");
    const existing = this.listBeats(episodeId);
    const lastEnd = existing[existing.length - 1]?.endTime ?? 0;
    const beat: LoroBeat = {
      id,
      name: input?.name ?? "New beat",
      description: input?.description,
      startTime: input?.startTime ?? lastEnd,
      endTime: input?.endTime ?? lastEnd + 5,
      color: input?.color,
    };
    this.upsertBeat(episodeId, beat, { skipReconcile: true });
    const episode = this.getEpisodeMap(episodeId);
    const order = asList(episode.get(LORO_EPISODE.BEATS_ORDER));
    if (order && !orderContains(order, id)) {
      order.push(id);
    }
    if (options?.skipReconcile) {
      return beat;
    }
    return this.reconcileBeatTiming(episodeId).find((item) => item.id === id) ?? beat;
  }

  upsertBeat(
    episodeId: string,
    beat: LoroBeat,
    options?: { skipReconcile?: boolean },
  ) {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const beats = asMap(episode.get(LORO_EPISODE.BEATS))!;
    let entry = asMap(beats.get(beat.id));
    if (!entry) entry = beats.setContainer(beat.id, new LoroMap());
    writeMapEntity(entry, { ...beat, id: beat.id });
    const order = asList(episode.get(LORO_EPISODE.BEATS_ORDER));
    if (order && !orderContains(order, beat.id)) {
      order.push(beat.id);
    }
    if (!options?.skipReconcile) {
      this.reconcileBeatTiming(episodeId);
    }
  }

  /** Shift beat ranges forward in list order so adjacent beats never overlap. */
  reconcileBeatTiming(episodeId: string): LoroBeat[] {
    const normalized = normalizeBeatTiming(this.listBeats(episodeId));
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const beats = asMap(episode.get(LORO_EPISODE.BEATS))!;
    for (const beat of normalized) {
      const entry = asMap(beats.get(beat.id));
      if (!entry) continue;
      writeMapEntity(entry, { ...beat, id: beat.id });
    }
    return normalized;
  }

  deleteBeat(episodeId: string, beatId: string) {
    const episode = this.getEpisodeMap(episodeId);
    asMap(episode.get(LORO_EPISODE.BEATS))?.delete(beatId);
    const order = asList(episode.get(LORO_EPISODE.BEATS_ORDER));
    if (order) removeFromList(order, beatId);
    for (const card of this.listInspirationCards(episodeId)) {
      if (card.beatId === beatId) {
        this.deleteInspirationCard(episodeId, card.id);
      }
    }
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

  listInspirationCards(episodeId: string): LoroInspirationCard[] {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const cards = asMap(episode.get(LORO_EPISODE.INSPIRATION_CARDS));
    if (!cards) return [];
    const json = cards.toJSON() as Record<string, unknown>;
    return Object.keys(json)
      .map((id) => {
        const map = asMap(cards.get(id));
        if (!map) return null;
        return readInspirationCard(map);
      })
      .filter((card): card is LoroInspirationCard => card != null)
      .sort((a, b) => a.timestamp - b.timestamp);
  }

  inspirationCardsByBeatId(
    episodeId: string,
  ): Record<string, LoroInspirationCard[]> {
    const grouped: Record<string, LoroInspirationCard[]> = {};
    for (const card of this.listInspirationCards(episodeId)) {
      if (!card.beatId) continue;
      (grouped[card.beatId] ??= []).push(card);
    }
    return grouped;
  }

  addInspirationCard(
    episodeId: string,
    input?: Partial<LoroInspirationCard>,
  ): LoroInspirationCard {
    const card: LoroInspirationCard = {
      id: input?.id?.trim() ? input.id.trim() : createLoroId("insp"),
      timestamp: input?.timestamp ?? 0,
      beatId: input?.beatId,
      inspirations: input?.inspirations ?? [],
      x: input?.x ?? 0,
      y: input?.y ?? 0,
    };
    this.upsertInspirationCard(episodeId, card);
    return card;
  }

  upsertInspirationCard(episodeId: string, card: LoroInspirationCard) {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const cards = asMap(episode.get(LORO_EPISODE.INSPIRATION_CARDS))!;
    let entry = asMap(cards.get(card.id));
    if (!entry) entry = cards.setContainer(card.id, new LoroMap());
    writeInspirationCard(entry, card);
    this.getMetaMap().set(LORO_META.UPDATED_AT, new Date().toISOString());
  }

  deleteInspirationCard(episodeId: string, cardId: string) {
    const episode = this.getEpisodeMap(episodeId);
    asMap(episode.get(LORO_EPISODE.INSPIRATION_CARDS))?.delete(cardId);
    this.getMetaMap().set(LORO_META.UPDATED_AT, new Date().toISOString());
  }

  findInspirationCardForBeat(episodeId: string, beatId: string) {
    return (
      this.listInspirationCards(episodeId).find(
        (card) => card.beatId === beatId,
      ) ?? null
    );
  }

  addInspiration(
    episodeId: string,
    cardId: string,
    input?: Partial<LoroInspiration>,
  ) {
    const episode = this.getEpisodeMap(episodeId);
    ensureEpisodeContainers(episode);
    const cards = asMap(episode.get(LORO_EPISODE.INSPIRATION_CARDS));
    const cardMap = cards ? asMap(cards.get(cardId)) : null;
    if (!cardMap) return null;

    let list = asList(cardMap.get("inspirations"));
    if (!list) list = cardMap.setContainer("inspirations", new LoroList());

    const inspiration: LoroInspiration = {
      id: input?.id?.trim() ? input.id.trim() : createLoroId("memo"),
      userId: input?.userId,
      content: input?.content ?? "",
      attachmentType: input?.attachmentType,
      attachmentPaths: input?.attachmentPaths ?? [],
    };
    const inspMap = list.insertContainer(list.length, new LoroMap());
    writeInspiration(inspMap, inspiration);
    this.getMetaMap().set(LORO_META.UPDATED_AT, new Date().toISOString());
    return inspiration;
  }

  updateInspiration(
    episodeId: string,
    cardId: string,
    inspirationId: string,
    patch: Partial<LoroInspiration>,
  ) {
    const inspMap = this.getInspirationMap(
      episodeId,
      cardId,
      inspirationId,
    );
    if (!inspMap) return false;
    const current = readInspiration(inspMap);
    writeInspiration(inspMap, { ...current, ...patch, id: inspirationId });
    this.getMetaMap().set(LORO_META.UPDATED_AT, new Date().toISOString());
    return true;
  }

  deleteInspiration(
    episodeId: string,
    cardId: string,
    inspirationId: string,
  ) {
    const cardMap = this.getInspirationCardMap(episodeId, cardId);
    const list = cardMap ? asList(cardMap.get("inspirations")) : null;
    if (!list) return false;
    for (let i = 0; i < list.length; i++) {
      const item = asMap(list.get(i));
      if (item?.get("id") === inspirationId) {
        list.delete(i, 1);
        this.getMetaMap().set(LORO_META.UPDATED_AT, new Date().toISOString());
        return true;
      }
    }
    return false;
  }

  private getInspirationCardMap(episodeId: string, cardId: string) {
    const episode = this.getEpisodeMap(episodeId);
    const cards = asMap(episode.get(LORO_EPISODE.INSPIRATION_CARDS));
    return cards ? asMap(cards.get(cardId)) : null;
  }

  private getInspirationMap(
    episodeId: string,
    cardId: string,
    inspirationId: string,
  ) {
    const cardMap = this.getInspirationCardMap(episodeId, cardId);
    const list = cardMap ? asList(cardMap.get("inspirations")) : null;
    if (!list) return null;
    for (let i = 0; i < list.length; i++) {
      const item = asMap(list.get(i));
      if (item?.get("id") === inspirationId) return item;
    }
    return null;
  }

  private scriptCharacters(): LoroCharacter[] {
    const byId = new Map<string, LoroCharacter>();
    for (const episode of this.listEpisodes()) {
      for (const node of this.getPlateValue(episode.id)) {
        if (!node || typeof node !== "object" || !("type" in node)) continue;
        if ((node as { type?: unknown }).type !== "character") continue;
        const id = (node as { characterId?: unknown }).characterId;
        if (typeof id !== "string" || !id.trim() || byId.has(id)) continue;
        const name = extractPlateText(node).trim();
        byId.set(id, { id, name: name || id });
      }
    }
    return [...byId.values()];
  }

  private scriptLocations(): LoroLocation[] {
    const byId = new Map<string, LoroLocation>();
    for (const episode of this.listEpisodes()) {
      for (const node of this.getPlateValue(episode.id)) {
        if (!node || typeof node !== "object" || !("type" in node)) continue;
        if ((node as { type?: unknown }).type !== "scene_heading") continue;
        const id = (node as { locationId?: unknown }).locationId;
        if (typeof id !== "string" || !id.trim() || byId.has(id)) continue;
        const heading = extractPlateText(node).trim();
        const parsed = parseSceneHeading(heading);
        byId.set(id, {
          id,
          name: parsed.locationName === "—" ? heading || id : parsed.locationName,
          scoutStatus: "pending",
        });
      }
    }
    return [...byId.values()];
  }

  listCharacters(): LoroCharacter[] {
    const characters = listEntities<LoroCharacter>(
      this.entityMap(LORO_PROJECT.CHARACTERS),
      [
        "id",
        "name",
        "gender",
        "occupation",
        "age",
        "bio",
        "color",
        "avatar",
        "imageNote",
        "x",
        "y",
      ],
    );
    return mergeMissingById(characters, this.scriptCharacters());
  }

  addCharacter(input?: Partial<LoroCharacter>) {
    const character: LoroCharacter = {
      id: input?.id?.trim() ? input.id.trim() : createLoroId("char"),
      name: input?.name ?? "",
      gender: input?.gender,
      occupation: input?.occupation,
      age: input?.age,
      bio: input?.bio,
      color: input?.color,
      avatar: input?.avatar,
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
    for (const relation of this.listCharacterRelations()) {
      if (relation.source === id || relation.target === id) {
        this.deleteCharacterRelation(relation.id);
      }
    }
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
    const locations = listEntities<LoroLocation>(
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
    return mergeMissingById(locations, this.scriptLocations());
  }

  addLocation(input?: Partial<LoroLocation>) {
    const location: LoroLocation = {
      ...input,
      id: input?.id ?? createLoroId("loc"),
      name: input?.name ?? "New location",
      scoutStatus: input?.scoutStatus ?? "pending",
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
      description: input?.description,
      ...input,
      id: input?.id ?? createLoroId("locgrp"),
      name: input?.name ?? "New group",
      color: input?.color ?? "#526c4b",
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
    const sceneIndex = scenes.findIndex((s) => s.id === sceneId);
    const scenePart = String(Math.max(sceneIndex, 0) + 1).padStart(2, "0");
    const shotPart = String(existing.length + 1).padStart(2, "0");
    const id = input?.id ?? createLoroId("shot");
    const shot: LoroShot = {
      id,
      sceneId,
      order: input?.order ?? existing.length,
      shotNumber: input?.shotNumber ?? `${scenePart}-${shotPart}`,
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

function mergeMissingById<T extends { id: string; name?: string }>(
  stored: T[],
  fallback: T[],
): T[] {
  const byId = new Map(stored.map((item) => [item.id, item]));
  for (const item of fallback) {
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
    } else if (!existing.name?.trim() && item.name?.trim()) {
      byId.set(item.id, { ...existing, name: item.name });
    }
  }
  return [...byId.values()];
}

function sceneOrderFromPlate(nodes: Descendant[]): Map<string, number> {
  const order = new Map<string, number>();
  for (const node of nodes) {
    if (!node || typeof node !== "object" || !("type" in node)) continue;
    if ((node as { type?: unknown }).type !== "scene_heading") continue;
    const sceneId = (node as { sceneId?: unknown }).sceneId;
    if (typeof sceneId === "string" && sceneId.trim() && !order.has(sceneId)) {
      order.set(sceneId, order.size);
    }
  }
  return order;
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

function readStringArrayFromListOrJson(value: unknown): string[] {
  const list = asList(value);
  if (list) {
    const out: string[] = [];
    for (let i = 0; i < list.length; i++) {
      const item = list.get(i);
      if (typeof item === "string") out.push(item);
    }
    return out;
  }
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }
  return [];
}

function readInspiration(value: unknown): LoroInspiration {
  const map = asMap(value);
  if (map) {
    return {
      id: str(map.get("id")) ?? "",
      userId: str(map.get("userId")),
      content: str(map.get("content")),
      attachmentType: str(map.get("attachmentType")),
      attachmentPaths: readStringArrayFromListOrJson(map.get("attachmentPaths")),
    };
  }
  if (value && typeof value === "object") {
    const json = value as Record<string, unknown>;
    return {
      id: typeof json.id === "string" ? json.id : "",
      userId: typeof json.userId === "string" ? json.userId : undefined,
      content: typeof json.content === "string" ? json.content : undefined,
      attachmentType:
        typeof json.attachmentType === "string"
          ? json.attachmentType
          : undefined,
      attachmentPaths: readStringArrayFromListOrJson(json.attachmentPaths),
    };
  }
  return { id: "" };
}

function writeInspiration(map: LoroMap, inspiration: LoroInspiration) {
  map.set("id", inspiration.id);
  if (inspiration.userId) map.set("userId", inspiration.userId);
  map.set("content", inspiration.content ?? "");
  if (inspiration.attachmentType) {
    map.set("attachmentType", inspiration.attachmentType);
  }
  let paths = asList(map.get("attachmentPaths"));
  if (!paths) paths = map.setContainer("attachmentPaths", new LoroList());
  else {
    while (paths.length > 0) paths.delete(0, 1);
  }
  for (const path of inspiration.attachmentPaths ?? []) {
    paths.push(path);
  }
}

function readInspirationCard(map: LoroMap): LoroInspirationCard {
  const inspirationsRaw = map.get("inspirations");
  let inspirations: LoroInspiration[] = [];
  const list = asList(inspirationsRaw);
  if (list) {
    for (let i = 0; i < list.length; i++) {
      inspirations.push(readInspiration(list.get(i)));
    }
  } else if (Array.isArray(inspirationsRaw)) {
    inspirations = inspirationsRaw.map(readInspiration);
  }

  const timestamp = map.get("timestamp");
  const x = map.get("x");
  const y = map.get("y");

  return {
    id: str(map.get("id")) ?? "",
    timestamp: typeof timestamp === "number" ? timestamp : 0,
    beatId: str(map.get("beatId")),
    x: typeof x === "number" ? x : 0,
    y: typeof y === "number" ? y : 0,
    inspirations,
  };
}

function writeInspirationCard(entry: LoroMap, card: LoroInspirationCard) {
  entry.set("id", card.id);
  entry.set("timestamp", card.timestamp);
  if (card.beatId) entry.set("beatId", card.beatId);
  else entry.delete("beatId");
  entry.set("x", card.x ?? 0);
  entry.set("y", card.y ?? 0);

  let list = asList(entry.get("inspirations"));
  if (!list) list = entry.setContainer("inspirations", new LoroList());
  else {
    while (list.length > 0) list.delete(0, 1);
  }
  for (const inspiration of card.inspirations) {
    const inspMap = list.insertContainer(list.length, new LoroMap());
    writeInspiration(inspMap, inspiration);
  }
}
