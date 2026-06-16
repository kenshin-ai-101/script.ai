import type {
  LoroBeat,
  LoroCharacter,
  LoroCharacterRelation,
  LoroLocation,
  LoroLocationGroup,
  LoroProp,
  LoroScene,
  LoroShot,
} from "@laper/loro";
import { LORO_META } from "@laper/loro";

import {
  replanBeatTimingNormalized,
  type ReplanBeatTimingStrategy,
} from "./beat-timing";
import { buildProjectMetaOutput } from "./project-meta";
import type {
  EditEntitiesInput,
  EditEntityInput,
  ScreenplayToolContext,
  ToolResult,
} from "./types";

function stringField(
  fields: Record<string, unknown> | undefined,
  ...keys: string[]
) {
  for (const key of keys) {
    const value = fields?.[key];
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
  }
  return undefined;
}

function numberField(
  fields: Record<string, unknown> | undefined,
  ...keys: string[]
) {
  for (const key of keys) {
    const value = fields?.[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
}

function projectMetaPatch(fields: Record<string, unknown> | undefined) {
  return {
    projectTitle: stringField(fields, "projectTitle", "project_title", "title"),
    projectDescription: stringField(
      fields,
      "projectDescription",
      "project_description",
      "description",
    ),
    projectAuthor: stringField(fields, "projectAuthor", "project_author", "author"),
    projectGenre: stringField(fields, "projectGenre", "project_genre", "genre"),
    projectSynopsis: stringField(
      fields,
      "projectSynopsis",
      "project_synopsis",
      "synopsis",
    ),
    projectType: stringField(fields, "projectType", "project_type", "type"),
    projectDuration: numberField(
      fields,
      "projectDuration",
      "project_duration",
      "duration",
    ),
  };
}

function fieldValue(
  fields: Record<string, unknown>,
  camelKey: string,
  snakeKey = camelKey.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`),
) {
  return fields[camelKey] ?? fields[snakeKey];
}

function applyKnownFields<T extends Record<string, unknown>>(
  base: T,
  fields: Record<string, unknown>,
  keys: (keyof T & string)[],
): T {
  const out = { ...base };
  for (const key of keys) {
    const value = fieldValue(fields, key);
    if (value !== undefined) {
      (out as Record<string, unknown>)[key] = value;
    }
  }
  return out;
}

function normalizeAndPersistBeatTiming(
  doc: NonNullable<ScreenplayToolContext["projectDoc"]>,
  episodeId: string,
): LoroBeat[] {
  return doc.reconcileBeatTiming(episodeId);
}

function arrayField<T = unknown>(
  input: Record<string, unknown>,
  ...keys: string[]
): T[] | undefined {
  for (const key of keys) {
    const value = input[key];
    if (Array.isArray(value)) return value as T[];
  }
  return undefined;
}

function normalizeEditEntitiesInput(input: EditEntitiesInput) {
  const raw = input as unknown as Record<string, unknown>;
  let op = String(raw.op ?? "");
  const replaceBeats = op === "replace_beats";
  if (/^(create|update|replace)_characters$/.test(op)) op = "upsert_characters";
  if (/^(create|update|replace)_locations$/.test(op)) op = "upsert_locations";
  if (/^(create|update|replace)_beats$/.test(op)) op = "upsert_beats";
  if (/^(create|update|upsert)_beat$/.test(op)) op = "upsert_beats";

  const singleBeat =
    raw.beat && typeof raw.beat === "object" ? [raw.beat] : undefined;
  return {
    ...input,
    op,
    characters:
      input.characters ??
      arrayField(raw, "characters", "items", "entities"),
    locations:
      input.locations ??
      arrayField(raw, "locations", "items", "entities"),
    beats:
      input.beats ??
      singleBeat ??
      arrayField(raw, "beats", "items", "entities"),
    beat_ids: input.beat_ids ?? (arrayField<string>(raw, "beat_ids", "ids")),
    replaceBeats,
  };
}

type NormalizedEntityType =
  | "character"
  | "location"
  | "location_group"
  | "character_relation"
  | "prop"
  | "scene"
  | "beat"
  | "shot"
  | "project_meta";

function normalizeEntityType(value: EditEntityInput["entity_type"]): NormalizedEntityType {
  switch (value) {
    case "characters":
      return "character";
    case "locations":
      return "location";
    case "location_groups":
      return "location_group";
    case "character_relations":
      return "character_relation";
    case "props":
      return "prop";
    case "scenes":
      return "scene";
    case "beats":
      return "beat";
    case "shots":
      return "shot";
    default:
      return value;
  }
}

function normalizeEditEntityInput(input: EditEntityInput): {
  entityType: NormalizedEntityType;
  op: "create" | "update" | "delete";
  fields: Record<string, unknown>;
} {
  let entityType = normalizeEntityType(input.entity_type);
  let op: "create" | "update" | "delete" =
    input.op.startsWith("update")
      ? "update"
      : input.op.startsWith("delete")
        ? "delete"
        : "create";

  const aliased = input.op.match(/^(create|update|delete)_(.+)$/);
  if (aliased) {
    op = aliased[1] as "create" | "update" | "delete";
    entityType = normalizeEntityType(aliased[2] as EditEntityInput["entity_type"]);
  }

  const reserved = new Set(["entity_type", "op", "id", "fields"]);
  const topLevelFields = Object.fromEntries(
    Object.entries(input as unknown as Record<string, unknown>).filter(
      ([key, value]) => !reserved.has(key) && value !== undefined,
    ),
  );

  return {
    entityType,
    op,
    fields: { ...topLevelFields, ...(input.fields ?? {}) },
  };
}

export async function executeEditEntity(
  ctx: ScreenplayToolContext,
  input: EditEntityInput,
): Promise<ToolResult> {
  const doc = ctx.projectDoc;
  if (!doc) {
    return { ok: false, summary: "Project document not loaded" };
  }

  const { episodeId } = ctx;
  const { entityType, op, fields } = normalizeEditEntityInput(input);

  if (entityType === "project_meta") {
    if (op === "delete") {
      return { ok: false, summary: "project_meta cannot be deleted" };
    }
    doc.updateCoverMeta(projectMetaPatch(fields));
    const meta = doc.getMetaMap();
    const projectType = stringField(fields, "projectType", "project_type", "type");
    const projectDuration = numberField(
      fields,
      "projectDuration",
      "project_duration",
      "duration",
    );
    if (projectType !== undefined) meta.set(LORO_META.PROJECT_TYPE, projectType);
    if (projectDuration !== undefined) {
      meta.set(LORO_META.PROJECT_DURATION, projectDuration);
    }
    meta.set(LORO_META.UPDATED_AT, new Date().toISOString());
    await ctx.persist();
    return {
      ok: true,
      summary: "Updated project meta",
      data: buildProjectMetaOutput(doc, ctx.projectId),
    };
  }

  if (op === "delete") {
    if (!input.id) return { ok: false, summary: "delete requires id" };
    if (entityType === "character") doc.deleteCharacter(input.id);
    if (entityType === "location") doc.deleteLocation(input.id);
    if (entityType === "location_group") doc.deleteLocationGroup(input.id);
    if (entityType === "character_relation") {
      doc.deleteCharacterRelation(input.id);
    }
    if (entityType === "prop") doc.deleteProp(input.id);
    if (entityType === "scene") doc.deleteScene(episodeId, input.id);
    if (entityType === "beat") doc.deleteBeat(episodeId, input.id);
    if (entityType === "shot") doc.deleteShot(episodeId, input.id);
    await ctx.persist();
    return {
      ok: true,
      summary: `Deleted ${entityType}`,
      data: { entity_type: entityType, id: input.id },
    };
  }

  if (entityType === "character") {
    const row = {
      id: input.id,
      name: stringField(fields, "name") ?? "New character",
      gender: stringField(fields, "gender"),
      occupation: stringField(fields, "occupation"),
      age: stringField(fields, "age"),
      bio: stringField(fields, "bio", "description"),
      color: stringField(fields, "color"),
      avatar: stringField(fields, "avatar", "avatar_url", "image", "image_url"),
      imageNote: stringField(fields, "imageNote", "image_note"),
      x: numberField(fields, "x"),
      y: numberField(fields, "y"),
    };
    const saved =
      op === "update" && input.id
        ? (doc.upsertCharacter({ ...row, id: input.id }), { ...row, id: input.id })
        : doc.addCharacter(row);
    await ctx.persist();
    return {
      ok: true,
      summary: `${op === "update" ? "Updated" : "Created"} character`,
      data: saved,
    };
  }

  if (entityType === "location") {
    const row = applyKnownFields<Partial<LoroLocation>>({
      id: input.id,
      name: stringField(fields, "name") ?? "New location",
      description: stringField(fields, "description", "bio"),
      address: stringField(fields, "address"),
    }, fields, [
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
    ]);
    const saved =
      op === "update" && input.id
        ? (doc.upsertLocation({
          ...row,
          id: input.id,
          name: row.name ?? "New location",
        }),
          { ...row, id: input.id, name: row.name ?? "New location" })
        : doc.addLocation(row);
    await ctx.persist();
    return {
      ok: true,
      summary: `${op === "update" ? "Updated" : "Created"} location`,
      data: saved,
    };
  }

  if (entityType === "location_group") {
    const row = applyKnownFields<Partial<LoroLocationGroup>>({
      id: input.id,
      name: stringField(fields, "name") ?? "New group",
      description: stringField(fields, "description"),
      color: stringField(fields, "color"),
    }, fields, ["x", "y"]);
    const saved =
      op === "update" && input.id
        ? (doc.upsertLocationGroup({
          ...row,
          id: input.id,
          name: row.name ?? "New group",
        }),
          { ...row, id: input.id, name: row.name ?? "New group" })
        : doc.addLocationGroup(row);
    await ctx.persist();
    return {
      ok: true,
      summary: `${op === "update" ? "Updated" : "Created"} location_group`,
      data: saved,
    };
  }

  if (entityType === "character_relation") {
    const row: LoroCharacterRelation = {
      id: input.id ?? "",
      source: stringField(fields, "source", "source_id") ?? "",
      target: stringField(fields, "target", "target_id") ?? "",
      sourceToTarget: stringField(fields, "sourceToTarget", "source_to_target"),
      targetToSource: stringField(fields, "targetToSource", "target_to_source"),
      description: stringField(fields, "description"),
    };
    if (!row.source || !row.target) {
      return {
        ok: false,
        summary: "character_relation requires source and target",
      };
    }
    const id = input.id ?? `REL_${row.source}_${row.target}`;
    const saved = { ...row, id };
    doc.upsertCharacterRelation(saved);
    await ctx.persist();
    return {
      ok: true,
      summary: `${op === "update" ? "Updated" : "Created"} character_relation`,
      data: saved,
    };
  }

  if (entityType === "prop") {
    const row: Partial<LoroProp> = {
      id: input.id,
      name: stringField(fields, "name") ?? "New prop",
      category: stringField(fields, "category"),
      description: stringField(fields, "description"),
      color: stringField(fields, "color"),
      imageNote: stringField(fields, "imageNote", "image_note"),
    };
    const saved =
      op === "update" && input.id
        ? (doc.upsertProp({ ...row, id: input.id, name: row.name ?? "New prop" }),
          { ...row, id: input.id })
        : doc.addProp(row);
    await ctx.persist();
    return {
      ok: true,
      summary: `${op === "update" ? "Updated" : "Created"} prop`,
      data: saved,
    };
  }

  if (entityType === "scene") {
    if (op === "create") {
      return {
        ok: false,
        summary: "scene entities are derived from scene_heading nodes; use update/delete",
      };
    }
    if (!input.id) return { ok: false, summary: "scene update requires id" };
    const existing = doc.listScenes(episodeId).find((s) => s.id === input.id);
    const row = applyKnownFields<LoroScene>({
      id: input.id,
      name: stringField(fields, "name") ?? existing?.name ?? "Scene",
      locationId: stringField(fields, "locationId", "location_id") ?? existing?.locationId,
      locationType: stringField(fields, "locationType", "location_type") as LoroScene["locationType"],
      timeOfDay: stringField(fields, "timeOfDay", "time_of_day") as LoroScene["timeOfDay"],
      description: stringField(fields, "description") ?? existing?.description,
      artRequirements:
        stringField(fields, "artRequirements", "art_requirements") ??
        existing?.artRequirements,
      stillImage: stringField(fields, "stillImage", "still_image") ?? existing?.stillImage,
    }, fields, ["x", "y"]);
    doc.upsertScene(episodeId, { ...existing, ...row, id: input.id });
    await ctx.persist();
    return {
      ok: true,
      summary: "Updated scene",
      data: { ...existing, ...row, id: input.id },
    };
  }

  if (entityType === "beat") {
    const row = {
      id: input.id,
      name: stringField(fields, "name") ?? "New beat",
      description: stringField(fields, "description"),
      startTime: numberField(fields, "startTime", "start_time") ?? 0,
      endTime: numberField(fields, "endTime", "end_time") ?? 10,
      color: stringField(fields, "color"),
    };
    const saved =
      op === "update" && input.id
        ? (doc.upsertBeat(
            episodeId,
            { ...row, id: input.id },
            { skipReconcile: true },
          ),
          { ...row, id: input.id })
        : doc.addBeat(episodeId, row, { skipReconcile: true });
    const normalized = normalizeAndPersistBeatTiming(doc, episodeId);
    const normalizedSaved =
      normalized.find((beat) => beat.id === saved.id) ?? saved;
    await ctx.persist();
    return {
      ok: true,
      summary: `${op === "update" ? "Updated" : "Created"} beat`,
      data: normalizedSaved,
    };
  }

  if (entityType === "shot") {
    const row = applyKnownFields<Partial<LoroShot>>({
      id: input.id,
      sceneId: stringField(fields, "sceneId", "scene_id") ?? "",
      shotNumber: stringField(fields, "shotNumber", "shot_number"),
      size: stringField(fields, "size"),
      angle: stringField(fields, "angle"),
      movement: stringField(fields, "movement"),
      lens: stringField(fields, "lens"),
      description: stringField(fields, "description"),
      storyboardImage: stringField(fields, "storyboardImage", "storyboard_image"),
      sketchPathsJson: stringField(fields, "sketchPathsJson", "sketch_paths_json"),
    }, fields, ["order", "duration"]);
    const saved =
      op === "update" && input.id
        ? (doc.upsertShot(episodeId, {
          ...row,
          id: input.id,
          sceneId: row.sceneId || doc.listScenes(episodeId)[0]?.id || "",
        } as LoroShot),
          { ...row, id: input.id })
        : doc.addShot(episodeId, row);
    await ctx.persist();
    return {
      ok: true,
      summary: `${op === "update" ? "Updated" : "Created"} shot`,
      data: saved,
    };
  }

  return { ok: false, summary: "Unknown edit_entity entity_type" };
}

export async function executeEditEntities(
  ctx: ScreenplayToolContext,
  rawInput: EditEntitiesInput,
): Promise<ToolResult> {
  const doc = ctx.projectDoc;
  if (!doc) {
    return { ok: false, summary: "Project document not loaded" };
  }

  const input = normalizeEditEntitiesInput(rawInput);
  const { episodeId } = ctx;

  switch (input.op) {
    case "update_project_meta": {
      const patch = input.patch;
      if (!patch) {
        return {
          ok: false,
          summary: "update_project_meta requires patch",
        };
      }
      doc.updateCoverMeta({
        projectTitle: patch.projectTitle,
        projectDescription: patch.projectDescription,
        projectAuthor: patch.projectAuthor,
        projectGenre: patch.projectGenre,
        projectSynopsis: patch.projectSynopsis,
      });
      const meta = doc.getMetaMap();
      if (patch.projectType !== undefined) {
        meta.set(LORO_META.PROJECT_TYPE, patch.projectType);
      }
      if (patch.projectDuration !== undefined) {
        meta.set(LORO_META.PROJECT_DURATION, patch.projectDuration);
      }
      meta.set(LORO_META.UPDATED_AT, new Date().toISOString());
      await ctx.persist();
      const payload = buildProjectMetaOutput(doc, ctx.projectId);
      return {
        ok: true,
        summary: "Updated project meta",
        data: payload,
      };
    }

    case "upsert_characters": {
      if (!Array.isArray(input.characters)) {
        return {
          ok: false,
          summary: "upsert_characters requires characters",
        };
      }
      const created: string[] = [];
      for (const row of input.characters) {
        const name = row.name?.trim();
        if (!name) continue;
        if (row.id) {
          const character: LoroCharacter = {
            id: row.id,
            name,
            gender: row.gender,
            occupation: row.occupation,
            age: row.age,
            bio: row.bio,
            color: row.color,
          };
          doc.upsertCharacter(character);
          created.push(character.id);
        } else {
          const saved = doc.addCharacter({
            name,
            gender: row.gender,
            occupation: row.occupation,
            age: row.age,
            bio: row.bio,
            color: row.color,
          });
          created.push(saved.id);
        }
      }
      await ctx.persist();
      return {
        ok: true,
        summary: `Upserted ${created.length} character(s)`,
        data: { ids: created },
      };
    }

    case "upsert_locations": {
      if (!Array.isArray(input.locations)) {
        return {
          ok: false,
          summary: "upsert_locations requires locations",
        };
      }
      const created: string[] = [];
      for (const row of input.locations) {
        const name = row.name?.trim();
        if (!name) continue;
        if (row.id) {
          const location: LoroLocation = {
            id: row.id,
            name,
            description: row.description,
            address: row.address,
          };
          doc.upsertLocation(location);
          created.push(location.id);
        } else {
          const saved = doc.addLocation({
            name,
            description: row.description,
            address: row.address,
          });
          created.push(saved.id);
        }
      }
      await ctx.persist();
      return {
        ok: true,
        summary: `Upserted ${created.length} location(s)`,
        data: { ids: created },
      };
    }

    case "upsert_beats": {
      if (!Array.isArray(input.beats)) {
        return {
          ok: false,
          summary: "upsert_beats requires beats",
        };
      }
      if (input.replaceBeats) {
        for (const beat of doc.listBeats(episodeId)) {
          doc.deleteBeat(episodeId, beat.id);
        }
      }
      const created: string[] = [];
      for (const rawRow of input.beats) {
        const row = rawRow as Record<string, unknown>;
        const id = stringField(row, "id");
        const name = stringField(row, "name")?.trim();
        if (!name && !id) continue;
        const description = stringField(row, "description");
        const color = stringField(row, "color");
        const startTime = numberField(row, "startTime", "start_time");
        const endTime = numberField(row, "endTime", "end_time");
        if (id) {
          const beat: LoroBeat = {
            id,
            name: name ?? "New beat",
            description,
            startTime: startTime ?? 0,
            endTime: endTime ?? 10,
            color,
          };
          doc.upsertBeat(episodeId, beat, { skipReconcile: true });
          created.push(beat.id);
        } else {
          const saved = doc.addBeat(
            episodeId,
            {
              name: name ?? "New beat",
              description,
              startTime,
              endTime,
              color,
            },
            { skipReconcile: true },
          );
          created.push(saved.id);
        }
      }
      const beats = normalizeAndPersistBeatTiming(doc, episodeId);
      await ctx.persist();
      return {
        ok: true,
        summary: `Upserted ${created.length} beat(s)`,
        data: { ids: created, beats: beats.filter((beat) => created.includes(beat.id)) },
      };
    }

    case "set_beats_order": {
      if (!Array.isArray(input.beat_ids)) {
        return {
          ok: false,
          summary: "set_beats_order requires beat_ids",
        };
      }
      doc.setBeatsOrder(episodeId, input.beat_ids);
      const beats = normalizeAndPersistBeatTiming(doc, episodeId);
      await ctx.persist();
      return {
        ok: true,
        summary: `Set beat order (${input.beat_ids.length} beats)`,
        data: { beat_ids: input.beat_ids, beats },
      };
    }

    case "replan_beat_timing": {
      const beats = doc.listBeats(episodeId);
      if (beats.length === 0) {
        return { ok: false, summary: "No beats to replan" };
      }
      if (input.total_minutes === undefined) {
        return { ok: false, summary: "replan_beat_timing requires total_minutes" };
      }
      const strategy: ReplanBeatTimingStrategy =
        input.strategy ?? "proportional";
      const next = replanBeatTimingNormalized(
        beats,
        input.total_minutes,
        strategy,
      );
      for (const beat of next) {
        doc.upsertBeat(episodeId, beat, { skipReconcile: true });
      }
      const normalized = doc.reconcileBeatTiming(episodeId);
      await ctx.persist();
      return {
        ok: true,
        summary: `Replanned beat timing (${input.total_minutes} min, ${strategy})`,
        data: { beats: normalized },
      };
    }

    case "delete_entity": {
      if (!input.id) {
        return { ok: false, summary: "delete_entity requires id" };
      }
      if (input.entity_type === "character") {
        doc.deleteCharacter(input.id);
      } else if (input.entity_type === "location") {
        doc.deleteLocation(input.id);
      } else {
        doc.deleteBeat(episodeId, input.id);
      }
      await ctx.persist();
      return {
        ok: true,
        summary: `Deleted ${input.entity_type} ${input.id}`,
      };
    }

    default:
      return { ok: false, summary: "Unknown edit_entities op" };
  }
}
