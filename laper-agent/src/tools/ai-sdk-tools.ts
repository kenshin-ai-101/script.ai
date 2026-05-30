import { tool } from "ai";
import { z } from "zod";


const scopeSchema = z.object({
  mode: z.enum(["outline", "scene", "range", "node", "cursor", "full"]),
  scene_number: z.number().int().positive().optional(),
  scene_id: z.string().min(1).optional(),
  node_index: z.number().int().nonnegative().optional(),
  from_index: z.number().int().nonnegative().optional(),
  to_index: z.number().int().nonnegative().optional(),
  line: z.number().int().positive().optional(),
  start_line: z.number().int().positive().optional(),
  end_line: z.number().int().positive().optional(),
});

const readScriptSchema = z.object({
  scope: scopeSchema.optional(),
  mode: scopeSchema.shape.mode.optional(),
  scene_number: scopeSchema.shape.scene_number.optional(),
  scene_id: scopeSchema.shape.scene_id.optional(),
  node_index: scopeSchema.shape.node_index.optional(),
  from_index: scopeSchema.shape.from_index.optional(),
  to_index: scopeSchema.shape.to_index.optional(),
  line: scopeSchema.shape.line.optional(),
  start_line: scopeSchema.shape.start_line.optional(),
  end_line: scopeSchema.shape.end_line.optional(),
}).passthrough();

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
  entity_type: z.enum([
    "character",
    "characters",
    "location",
    "locations",
    "location_group",
    "location_groups",
    "character_relation",
    "character_relations",
    "prop",
    "props",
    "scene",
    "scenes",
    "beat",
    "beats",
    "shot",
    "shots",
    "project_meta",
  ]),
  op: z.enum([
    "create",
    "update",
    "delete",
    "create_character",
    "create_location",
    "create_location_group",
    "create_character_relation",
    "create_prop",
    "create_scene",
    "create_beat",
    "create_shot",
    "update_character",
    "update_location",
    "update_location_group",
    "update_character_relation",
    "update_prop",
    "update_scene",
    "update_beat",
    "update_shot",
    "update_project_meta",
    "delete_character",
    "delete_location",
    "delete_location_group",
    "delete_character_relation",
    "delete_prop",
    "delete_scene",
    "delete_beat",
    "delete_shot",
  ]),
  id: z.string().optional(),
  fields: z.record(z.unknown()).optional(),
}).passthrough();

/** Tool schemas for the chat API (execution happens on the client via onToolCall). */
export function createScreenplayToolDefinitions() {
  return {
    read_script: tool({
      description:
        "Read screenplay. outline = scene list (heading, node_id, scene_id, char_count); full = all nodes; also scene | range | node | cursor.",
      inputSchema: readScriptSchema,
    }),
    grep_script: tool({
      description: "Search the screenplay for a regex pattern.",
      inputSchema: z.object({
        pattern: z.string(),
        scope: z.object({ mode: scopeSchema.shape.mode.optional() }).optional(),
        max_matches: z.number().int().positive().max(200).optional(),
        max_results: z.number().int().positive().max(200).optional(),
      }),
    }),
    find_node: tool({
      description:
        "Find screenplay nodes by cursor, line, scene_number, character_name, or type. Returns node_id + brief for precise edits.",
      inputSchema: z.object({
        selector: z.object({
          by: z.enum(["cursor", "line", "scene_number", "character_name", "type"]),
          line: z.number().int().positive().optional(),
          scene_number: z.number().int().positive().optional(),
          character_name: z.string().min(1).optional(),
          type: z.string().min(1).optional(),
        }),
      }),
    }),
    read_entities: tool({
      description:
        "List project data. project_meta = title, type, duration, episode; or characters, locations, location_groups, character_relations, props, beats, scenes, shots, outline (story text).",
      inputSchema: z.object({
        entity_type: z.enum([
          "project_meta",
          "characters",
          "locations",
          "location_groups",
          "character_relations",
          "props",
          "beats",
          "scenes",
          "shots",
          "outline",
        ]),
        scope: z.unknown().optional(),
      }),
    }),
    edit_script: tool({
      description:
        "Edit screenplay nodes · op: insert(nodes+position) / patch(updates) / replace(start/end/replacement) / delete(target) / move(node_ids+position). Node ids are n0, n1, … from read_script.",
      inputSchema: editScriptSchema,
    }),
    edit_entity: tool({
      description:
        "Create/update/delete one project entity: character, location, location_group, character_relation, prop, scene, beat, shot, project_meta.",
      inputSchema: editEntitySchema,
    }),
    edit_entities: tool({
      description:
        "Write Loro project data (shows in app panels). Set op then the matching fields: update_project_meta+patch | upsert/create/replace_characters+characters | upsert/create/replace_locations+locations | upsert/create/replace_beats+beats | set_beats_order+beat_ids | replan_beat_timing+total_minutes | delete_entity+entity_type+id. Beat times are normalized after writes so adjacent beats do not overlap.",
      // Single object schema (DeepSeek rejects z.discriminatedUnion JSON Schema).
      inputSchema: z.object({
        op: z.enum([
          "update_project_meta",
          "upsert_characters",
          "create_characters",
          "update_characters",
          "replace_characters",
          "upsert_locations",
          "create_locations",
          "update_locations",
          "replace_locations",
          "upsert_beats",
          "create_beats",
          "update_beats",
          "replace_beats",
          "upsert_beat",
          "create_beat",
          "update_beat",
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
              avatar: z.string().optional(),
              imageNote: z.string().optional(),
              x: z.number().optional(),
              y: z.number().optional(),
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
              start_time: z.number().nonnegative().optional(),
              endTime: z.number().nonnegative().optional(),
              end_time: z.number().nonnegative().optional(),
              color: z.string().optional(),
            }),
          )
          .max(60)
          .optional(),
        beat: z
          .object({
            id: z.string().optional(),
            name: z.string().optional(),
            description: z.string().optional(),
            startTime: z.number().nonnegative().optional(),
            start_time: z.number().nonnegative().optional(),
            endTime: z.number().nonnegative().optional(),
            end_time: z.number().nonnegative().optional(),
            color: z.string().optional(),
          })
          .optional(),
        items: z.array(z.unknown()).max(60).optional(),
        entities: z.array(z.unknown()).max(60).optional(),
        beat_ids: z.array(z.string()).max(60).optional(),
        ids: z.array(z.string()).max(60).optional(),
        total_minutes: z.number().positive().max(600).optional(),
        strategy: z.enum(["equal", "proportional"]).optional(),
        entity_type: z.enum(["character", "location", "beat"]).optional(),
        id: z.string().optional(),
      }),
    }),
  };
}
