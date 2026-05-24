import { tool } from "ai";
import { z } from "zod";


const scopeSchema = z.object({
  mode: z.enum(["outline", "scene", "range", "node", "cursor", "full"]),
  scene_number: z.number().int().positive().optional(),
  node_index: z.number().int().nonnegative().optional(),
  from_index: z.number().int().nonnegative().optional(),
  to_index: z.number().int().nonnegative().optional(),
});

const toolScriptNodeSchema = z.discriminatedUnion("nodetype", [
  z.object({
    nodetype: z.literal("scene_heading"),
    int_ext: z.enum(["INT", "EXT", "INT_EXT"]).optional(),
    location_name: z.string().min(1).optional(),
    time_of_day: z.string().min(1).optional(),
    location_id: z.string().optional(),
    scene_id: z.string().optional(),
  }),
  z.object({
    nodetype: z.literal("action"),
    content: z.string().min(1),
  }),
  z.object({
    nodetype: z.literal("character"),
    character_name: z.string().min(1).optional(),
    character_id: z.string().optional(),
  }),
  z.object({
    nodetype: z.literal("dialogue"),
    content: z.string().min(1),
    character_id: z.string().optional(),
  }),
  z.object({
    nodetype: z.literal("parenthetical"),
    content: z.string().min(1),
  }),
  z.object({
    nodetype: z.literal("transition"),
    transition_type: z.string().optional(),
  }),
  z.object({
    nodetype: z.literal("subtitle"),
    content: z.string().min(1),
  }),
  z.object({
    nodetype: z.literal("shot"),
    content: z.string().optional(),
    shot_label: z.string().optional(),
  }),
  z.object({
    nodetype: z.literal("comment"),
    content: z.string().min(1),
  }),
  z.object({
    nodetype: z.literal("general"),
    content: z.string().optional(),
  }),
]);

const positionSchema = z
  .object({
    at_end: z.boolean().optional(),
    after_node_id: z.string().optional(),
    before_node_id: z.string().optional(),
    at_line: z.number().int().positive().optional(),
  })
  .refine(
    (p) =>
      p.at_end ||
      p.after_node_id ||
      p.before_node_id ||
      p.at_line !== undefined,
    { message: "position requires at_end, after_node_id, before_node_id, or at_line" },
  );

const editScriptSchema = z.object({
  op: z.enum(["insert", "patch", "replace", "delete", "move"]),
  nodes: z.array(toolScriptNodeSchema).max(50).optional(),
  position: positionSchema.optional(),
  updates: z
    .array(
      z.object({
        node_id: z.string(),
        set_text: z.string().optional(),
        set_attrs: z.record(z.unknown()).optional(),
      }),
    )
    .max(50)
    .optional(),
  start_node_id: z.string().optional(),
  end_node_id: z.string().optional(),
  replacement: z.array(toolScriptNodeSchema).max(100).optional(),
  target: z
    .union([
      z.object({ node_ids: z.array(z.string()).min(1).max(50) }),
      z.object({
        range: z.object({
          start_node_id: z.string(),
          end_node_id: z.string(),
        }),
      }),
    ])
    .optional(),
  node_ids: z.array(z.string()).max(50).optional(),
});

const editEntitySchema = z.object({
  entity_type: z.enum(["character", "location", "beat", "project_meta"]),
  op: z.enum(["create", "update", "delete"]),
  id: z.string().optional(),
  fields: z.record(z.unknown()).optional(),
});

/** Tool schemas for the chat API (execution happens on the client via onToolCall). */
export function createScreenplayToolDefinitions() {
  return {
    read_script: tool({
      description:
        "Read screenplay. outline = scene list (heading, node_id, scene_id, char_count); full = all nodes; also scene | range | node | cursor.",
      inputSchema: z.object({ scope: scopeSchema }),
    }),
    grep_script: tool({
      description: "Search the screenplay for a regex pattern.",
      inputSchema: z.object({
        pattern: z.string(),
        scope: z.object({ mode: scopeSchema.shape.mode.optional() }).optional(),
        max_matches: z.number().int().positive().max(50).optional(),
      }),
    }),
    read_entities: tool({
      description:
        "List project data. project_meta = title, type, duration, episode; or characters, locations, props, beats, scenes, shots, outline (story text).",
      inputSchema: z.object({
        entity_type: z.enum([
          "project_meta",
          "characters",
          "locations",
          "props",
          "beats",
          "scenes",
          "shots",
          "outline",
        ]),
      }),
    }),
    edit_script: tool({
      description:
        "Edit screenplay nodes · op: insert(nodes+position) / patch(updates) / replace(start/end/replacement) / delete(target) / move(node_ids+position). Node ids are n0, n1, … from read_script.",
      inputSchema: editScriptSchema,
    }),
    edit_entity: tool({
      description:
        "Create/update/delete one project entity. entity_type: character/location/beat/project_meta. Use fields for schema fields; returns created id for script references.",
      inputSchema: editEntitySchema,
    }),
    edit_entities: tool({
      description:
        "Write Loro project data (shows in app panels). Set op then the matching fields: update_project_meta+patch | upsert_characters+characters | upsert_locations+locations | upsert_beats+beats | set_beats_order+beat_ids | replan_beat_timing+total_minutes | delete_entity+entity_type+id.",
      // Single object schema (DeepSeek rejects z.discriminatedUnion JSON Schema).
      inputSchema: z.object({
        op: z.enum([
          "update_project_meta",
          "upsert_characters",
          "upsert_locations",
          "upsert_beats",
          "set_beats_order",
          "replan_beat_timing",
          "delete_entity",
        ]),
        patch: z
          .object({
            projectTitle: z.string().optional(),
            projectDescription: z.string().optional(),
            projectAuthor: z.string().optional(),
            projectGenre: z.string().optional(),
            projectSynopsis: z.string().optional(),
            projectType: z.string().optional(),
            projectDuration: z.number().positive().max(600).optional(),
          })
          .optional(),
        characters: z
          .array(
            z.object({
              id: z.string().optional(),
              name: z.string().optional(),
              gender: z.string().optional(),
              occupation: z.string().optional(),
              age: z.string().optional(),
              bio: z.string().optional(),
              color: z.string().optional(),
            }),
          )
          .max(40)
          .optional(),
        locations: z
          .array(
            z.object({
              id: z.string().optional(),
              name: z.string().optional(),
              description: z.string().optional(),
              address: z.string().optional(),
            }),
          )
          .max(40)
          .optional(),
        beats: z
          .array(
            z.object({
              id: z.string().optional(),
              name: z.string().optional(),
              description: z.string().optional(),
              startTime: z.number().nonnegative().optional(),
              endTime: z.number().nonnegative().optional(),
              color: z.string().optional(),
            }),
          )
          .max(60)
          .optional(),
        beat_ids: z.array(z.string()).max(60).optional(),
        total_minutes: z.number().positive().max(600).optional(),
        strategy: z.enum(["equal", "proportional"]).optional(),
        entity_type: z.enum(["character", "location", "beat"]).optional(),
        id: z.string().optional(),
      }),
    }),
  };
}
