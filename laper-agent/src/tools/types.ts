import type { Descendant } from "slate";
import type { LoroProjectDoc } from "@laper/loro";

export type ScopeMode =
  | "outline"
  | "scene"
  | "range"
  | "node"
  | "cursor"
  | "full";

export type ReadScriptInput = {
  scope?: {
    mode: ScopeMode;
    scene_number?: number;
    scene_id?: string;
    node_index?: number;
    from_index?: number;
    to_index?: number;
    line?: number;
    start_line?: number;
    end_line?: number;
  };
  mode?: ScopeMode;
  scene_number?: number;
  scene_id?: string;
  node_index?: number;
  from_index?: number;
  to_index?: number;
  line?: number;
  start_line?: number;
  end_line?: number;
};

export type GrepScriptInput = {
  pattern: string;
  scope?: { mode?: ScopeMode };
  max_matches?: number;
  max_results?: number;
};

export type ReadEntitiesInput = {
  entity_type:
    | "characters"
    | "locations"
    | "location_groups"
    | "character_relations"
    | "props"
    | "beats"
    | "scenes"
    | "shots"
    | "outline"
    | "project_meta";
  scope?: unknown;
};

export type FindNodeInput = {
  selector: {
    by: "cursor" | "line" | "scene_number" | "character_name" | "type";
    line?: number;
    scene_number?: number;
    character_name?: string;
    type?: string;
  };
};

export type ToolScriptNode = {
  nodetype:
    | "scene_heading"
    | "action"
    | "character"
    | "dialogue"
    | "parenthetical"
    | "transition"
    | "subtitle"
    | "shot"
    | "comment"
    | "general";
  content?: string;
  character_name?: string;
  character_id?: string;
  location_name?: string;
  location_id?: string;
  /** Existing or preallocated scene entity id, e.g. SCENE_xxxxxxxx. */
  scene_id?: string;
  int_ext?: string;
  time_of_day?: string;
  transition_type?: string;
  shot_label?: string;
};

export type EditScriptPosition = {
  at_end?: boolean;
  after_node_id?: string;
  before_node_id?: string;
  /** 1-based line number */
  at_line?: number;
};

export type EditScriptPatchUpdate = {
  node_id: string;
  set_text?: string;
  set_attrs?: Record<string, unknown>;
};

export type EntityCharacterInput = {
  id?: string;
  name?: string;
  gender?: string;
  occupation?: string;
  age?: string;
  bio?: string;
  color?: string;
  avatar?: string;
  imageNote?: string;
  x?: number;
  y?: number;
};

export type EntityLocationInput = {
  id?: string;
  name?: string;
  description?: string;
  address?: string;
};

export type EntityBeatInput = {
  id?: string;
  name?: string;
  description?: string;
  startTime?: number;
  endTime?: number;
  color?: string;
};

export type ProjectMetaPatch = {
  projectTitle?: string;
  projectDescription?: string;
  projectAuthor?: string;
  projectGenre?: string;
  projectSynopsis?: string;
  projectType?: string;
  projectDuration?: number;
};

export type EditEntityInput = {
  entity_type:
    | "character"
    | "characters"
    | "location"
    | "locations"
    | "location_group"
    | "location_groups"
    | "character_relation"
    | "character_relations"
    | "prop"
    | "props"
    | "scene"
    | "scenes"
    | "beat"
    | "beats"
    | "shot"
    | "shots"
    | "project_meta";
  op:
    | "create"
    | "update"
    | "delete"
    | "create_character"
    | "create_location"
    | "create_location_group"
    | "create_character_relation"
    | "create_prop"
    | "create_scene"
    | "create_beat"
    | "create_shot"
    | "update_character"
    | "update_location"
    | "update_location_group"
    | "update_character_relation"
    | "update_prop"
    | "update_scene"
    | "update_beat"
    | "update_shot"
    | "update_project_meta"
    | "delete_character"
    | "delete_location"
    | "delete_location_group"
    | "delete_character_relation"
    | "delete_prop"
    | "delete_scene"
    | "delete_beat"
    | "delete_shot";
  id?: string;
  fields?: Record<string, unknown>;
};

export type EditEntitiesInput =
  {
    op:
      | "update_project_meta"
      | "upsert_characters"
      | "create_characters"
      | "update_characters"
      | "replace_characters"
      | "upsert_locations"
      | "create_locations"
      | "update_locations"
      | "replace_locations"
      | "upsert_beats"
      | "create_beats"
      | "update_beats"
      | "replace_beats"
      | "upsert_beat"
      | "create_beat"
      | "update_beat"
      | "set_beats_order"
      | "replan_beat_timing"
      | "delete_entity";
    patch?: ProjectMetaPatch;
    characters?: EntityCharacterInput[];
    locations?: EntityLocationInput[];
    beats?: (EntityBeatInput & { start_time?: number; end_time?: number })[];
    beat?: EntityBeatInput & { start_time?: number; end_time?: number };
    items?: unknown[];
    entities?: unknown[];
    data?: unknown[] | Record<string, unknown>;
    beat_ids?: string[];
    ids?: string[];
    total_minutes?: number;
    strategy?: "equal" | "proportional";
    entity_type?: "character" | "location" | "beat" | "characters" | "locations" | "beats";
    id?: string;
  };

export type EditScriptInput =
  | {
      op: "insert";
      nodes: ToolScriptNode[];
      position: EditScriptPosition;
    }
  | {
      op: "patch";
      updates: EditScriptPatchUpdate[];
    }
  | {
      op: "replace";
      start_node_id: string;
      end_node_id: string;
      replacement: ToolScriptNode[];
    }
  | {
      op: "delete";
      target:
        | { node_ids: string[] }
        | { range: { start_node_id: string; end_node_id: string } };
    }
  | {
      op: "move";
      node_ids: string[];
      position: EditScriptPosition;
    };

export type ScreenplayToolContext = {
  projectDoc: LoroProjectDoc | null;
  /** UUID from the app route — used when Loro meta has no projectId yet. */
  projectId?: string;
  episodeId: string;
  plateNodes: Descendant[];
  /** Updated synchronously after each edit_script — avoids stale plate between batched inserts. */
  plateNodesLive?: { current: Descendant[] };
  /** Debounced save from the script editor */
  persist: () => Promise<void>;
  /** Immediate Loro writeback after agent edit_script */
  writePlate?: (nodes: Descendant[]) => Promise<void>;
  selectedSceneNodeIndex?: number | null;
};

export type ToolResult = {
  ok: boolean;
  summary: string;
  data?: unknown;
};
