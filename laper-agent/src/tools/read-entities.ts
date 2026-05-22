import type { ReadEntitiesInput, ScreenplayToolContext, ToolResult } from "./types";
import { buildProjectMetaOutput } from "./project-meta";

export function executeReadEntities(
  ctx: ScreenplayToolContext,
  input: ReadEntitiesInput,
): ToolResult {
  const doc = ctx.projectDoc;
  if (!doc) {
    return { ok: false, summary: "Project document not loaded" };
  }

  const { episodeId } = ctx;

  if (input.entity_type === "project_meta") {
    const payload = buildProjectMetaOutput(doc, ctx.projectId);
    return {
      ok: true,
      summary: "Read project meta",
      data: payload,
    };
  }

  let list: unknown[] = [];

  switch (input.entity_type) {
    case "characters":
      list = doc.listCharacters();
      break;
    case "locations":
      list = doc.listLocations();
      break;
    case "props":
      list = doc.listProps();
      break;
    case "beats":
      list = doc.listBeats(episodeId);
      break;
    case "scenes":
      list = doc.listScenes(episodeId);
      break;
    case "shots":
      list = doc.listShots(episodeId);
      break;
    case "outline": {
      const ep = doc.getEpisodeMap(episodeId);
      const outline = ep.get("story_outline");
      const text =
        outline != null &&
        typeof outline === "object" &&
        "toString" in outline
          ? String((outline as { toString: () => string }).toString())
          : "";
      return {
        ok: true,
        summary: "Story outline",
        data: { entity_type: "outline", text },
      };
    }
    default:
      return { ok: false, summary: `Unknown entity_type: ${input.entity_type}` };
  }

  return {
    ok: true,
    summary: `${input.entity_type}: ${list.length} item(s)`,
    data: { entity_type: input.entity_type, entities: list },
  };
}
