import type { LoroBeat, LoroCharacter, LoroLocation } from "@laper/loro";
import { LORO_META } from "@laper/loro";

import { replanBeatTiming, type ReplanBeatTimingStrategy } from "./beat-timing";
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

export function executeEditEntity(
  ctx: ScreenplayToolContext,
  input: EditEntityInput,
): ToolResult {
  const doc = ctx.projectDoc;
  if (!doc) {
    return { ok: false, summary: "Project document not loaded" };
  }

  const { episodeId } = ctx;
  const fields = input.fields ?? {};

  if (input.entity_type === "project_meta") {
    if (input.op === "delete") {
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
    void ctx.persist();
    return {
      ok: true,
      summary: "Updated project meta",
      data: buildProjectMetaOutput(doc, ctx.projectId),
    };
  }

  if (input.op === "delete") {
    if (!input.id) return { ok: false, summary: "delete requires id" };
    if (input.entity_type === "character") doc.deleteCharacter(input.id);
    if (input.entity_type === "location") doc.deleteLocation(input.id);
    if (input.entity_type === "beat") doc.deleteBeat(episodeId, input.id);
    void ctx.persist();
    return {
      ok: true,
      summary: `Deleted ${input.entity_type}`,
      data: { entity_type: input.entity_type, id: input.id },
    };
  }

  if (input.entity_type === "character") {
    const row = {
      id: input.id,
      name: stringField(fields, "name") ?? "New character",
      gender: stringField(fields, "gender"),
      occupation: stringField(fields, "occupation"),
      age: stringField(fields, "age"),
      bio: stringField(fields, "bio", "description"),
      color: stringField(fields, "color"),
    };
    const saved =
      input.op === "update" && input.id
        ? (doc.upsertCharacter({ ...row, id: input.id }), { ...row, id: input.id })
        : doc.addCharacter(row);
    void ctx.persist();
    return {
      ok: true,
      summary: `${input.op === "update" ? "Updated" : "Created"} character`,
      data: saved,
    };
  }

  if (input.entity_type === "location") {
    const row = {
      id: input.id,
      name: stringField(fields, "name") ?? "New location",
      description: stringField(fields, "description", "bio"),
      address: stringField(fields, "address"),
    };
    const saved =
      input.op === "update" && input.id
        ? (doc.upsertLocation({ ...row, id: input.id }), { ...row, id: input.id })
        : doc.addLocation(row);
    void ctx.persist();
    return {
      ok: true,
      summary: `${input.op === "update" ? "Updated" : "Created"} location`,
      data: saved,
    };
  }

  if (input.entity_type === "beat") {
    const row = {
      id: input.id,
      name: stringField(fields, "name") ?? "New beat",
      description: stringField(fields, "description"),
      startTime: numberField(fields, "startTime", "start_time") ?? 0,
      endTime: numberField(fields, "endTime", "end_time") ?? 10,
      color: stringField(fields, "color"),
    };
    const saved =
      input.op === "update" && input.id
        ? (doc.upsertBeat(episodeId, { ...row, id: input.id }),
          { ...row, id: input.id })
        : doc.addBeat(episodeId, row);
    void ctx.persist();
    return {
      ok: true,
      summary: `${input.op === "update" ? "Updated" : "Created"} beat`,
      data: saved,
    };
  }

  return { ok: false, summary: "Unknown edit_entity entity_type" };
}

export function executeEditEntities(
  ctx: ScreenplayToolContext,
  input: EditEntitiesInput,
): ToolResult {
  const doc = ctx.projectDoc;
  if (!doc) {
    return { ok: false, summary: "Project document not loaded" };
  }

  const { episodeId } = ctx;

  switch (input.op) {
    case "update_project_meta": {
      const patch = input.patch;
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
      void ctx.persist();
      const payload = buildProjectMetaOutput(doc, ctx.projectId);
      return {
        ok: true,
        summary: "Updated project meta",
        data: payload,
      };
    }

    case "upsert_characters": {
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
      void ctx.persist();
      return {
        ok: true,
        summary: `Upserted ${created.length} character(s)`,
        data: { ids: created },
      };
    }

    case "upsert_locations": {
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
      void ctx.persist();
      return {
        ok: true,
        summary: `Upserted ${created.length} location(s)`,
        data: { ids: created },
      };
    }

    case "upsert_beats": {
      const created: string[] = [];
      for (const row of input.beats) {
        const name = row.name?.trim();
        if (!name && !row.id) continue;
        if (row.id) {
          const beat: LoroBeat = {
            id: row.id,
            name: name ?? "New beat",
            description: row.description,
            startTime: row.startTime ?? 0,
            endTime: row.endTime ?? 10,
            color: row.color,
          };
          doc.upsertBeat(episodeId, beat);
          created.push(beat.id);
        } else {
          const saved = doc.addBeat(episodeId, {
            name: name ?? "New beat",
            description: row.description,
            startTime: row.startTime,
            endTime: row.endTime,
            color: row.color,
          });
          created.push(saved.id);
        }
      }
      void ctx.persist();
      return {
        ok: true,
        summary: `Upserted ${created.length} beat(s)`,
        data: { ids: created },
      };
    }

    case "set_beats_order": {
      doc.setBeatsOrder(episodeId, input.beat_ids);
      void ctx.persist();
      return {
        ok: true,
        summary: `Set beat order (${input.beat_ids.length} beats)`,
        data: { beat_ids: input.beat_ids },
      };
    }

    case "replan_beat_timing": {
      const beats = doc.listBeats(episodeId);
      if (beats.length === 0) {
        return { ok: false, summary: "No beats to replan" };
      }
      const strategy: ReplanBeatTimingStrategy =
        input.strategy ?? "proportional";
      const next = replanBeatTiming(beats, input.total_minutes, strategy);
      for (const beat of next) {
        doc.upsertBeat(episodeId, beat);
      }
      void ctx.persist();
      return {
        ok: true,
        summary: `Replanned beat timing (${input.total_minutes} min, ${strategy})`,
        data: { beats: next },
      };
    }

    case "delete_entity": {
      if (input.entity_type === "character") {
        doc.deleteCharacter(input.id);
      } else if (input.entity_type === "location") {
        doc.deleteLocation(input.id);
      } else {
        doc.deleteBeat(episodeId, input.id);
      }
      void ctx.persist();
      return {
        ok: true,
        summary: `Deleted ${input.entity_type} ${input.id}`,
      };
    }

    default:
      return { ok: false, summary: "Unknown edit_entities op" };
  }
}
