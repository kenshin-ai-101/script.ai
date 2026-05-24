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
  scope: {
    mode: ScopeMode;
    scene_number?: number;
    node_index?: number;
    from_index?: number;
    to_index?: number;
  };
};

export type GrepScriptInput = {
  pattern: string;
  scope?: { mode?: ScopeMode };
  max_matches?: number;
};

export type ReadEntitiesInput = {
  entity_type:
    | "characters"
    | "locations"
    | "props"
    | "beats"
    | "scenes"
    | "shots"
    | "outline"
    | "project_meta";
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
  entity_type: "character" | "location" | "beat" | "project_meta";
  op: "create" | "update" | "delete";
  id?: string;
  fields?: Record<string, unknown>;
};

export type EditEntitiesInput =
  | { op: "update_project_meta"; patch: ProjectMetaPatch }
  | { op: "upsert_characters"; characters: EntityCharacterInput[] }
  | { op: "upsert_locations"; locations: EntityLocationInput[] }
  | { op: "upsert_beats"; beats: EntityBeatInput[] }
  | { op: "set_beats_order"; beat_ids: string[] }
  | {
      op: "replan_beat_timing";
      total_minutes: number;
      strategy?: "equal" | "proportional";
    }
  | {
      op: "delete_entity";
      entity_type: "character" | "location" | "beat";
      id: string;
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
