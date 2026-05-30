import type { ScreenwritingAgentLabels } from "./context";
import type { ToolStatusLabels } from "./tool-status";

export function toolStatusLabelsFromAgentLabels(
  labels: ScreenwritingAgentLabels,
): ToolStatusLabels {
  return {
    read_script_full: labels.toolReadScriptFull,
    read_script_outline: labels.toolReadScriptOutline,
    read_script_scene: labels.toolReadScriptOutline,
    read_entities_outline: labels.toolReadScriptOutline,
    read_entities_project: labels.toolReadEntitiesProject,
    read_entities_beats: labels.toolReadEntitiesBeats,
    read_entities_characters: labels.toolReadEntitiesCharacters,
    read_entities_locations: labels.toolReadEntitiesLocations,
    grep_script: labels.toolReadScriptFull,
    edit_script: labels.toolEditScript,
    edit_entities: labels.toolEditEntities,
    edit_project_meta: labels.toolEditProjectMeta,
    edit_characters: labels.toolEditCharacters,
    edit_locations: labels.toolEditLocations,
    edit_beats: labels.toolEditBeats,
    edit_scenes: labels.toolEditScenes,
  };
}
