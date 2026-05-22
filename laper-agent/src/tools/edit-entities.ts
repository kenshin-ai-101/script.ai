import type { LoroBeat, LoroCharacter, LoroLocation } from "@laper/loro";
import { LORO_META } from "@laper/loro";

import { replanBeatTiming, type ReplanBeatTimingStrategy } from "./beat-timing";
import { buildProjectMetaOutput } from "./project-meta";
import type { EditEntitiesInput, ScreenplayToolContext, ToolResult } from "./types";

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
