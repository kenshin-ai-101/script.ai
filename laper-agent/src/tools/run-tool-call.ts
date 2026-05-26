import { executeEditEntities, executeEditEntity } from "./edit-entities";
import { executeEditScript } from "./edit-script";
import { executeFindNode } from "./find-node";
import { executeGrepScript } from "./grep-script";
import { executeReadEntities } from "./read-entities";
import { executeReadScript } from "./read-script";
import type {
  EditEntitiesInput,
  EditEntityInput,
  EditScriptInput,
  FindNodeInput,
  GrepScriptInput,
  ReadEntitiesInput,
  ReadScriptInput,
  ScreenplayToolContext,
  ToolResult,
} from "./types";

/** Run a screenplay tool on the client (production chat.laper.ai + local dev). */
export async function executeScreenplayToolCall(
  ctx: ScreenplayToolContext,
  toolName: string,
  args: unknown,
): Promise<ToolResult> {
  try {
    switch (toolName) {
      case "read_script":
        return executeReadScript(ctx, args as ReadScriptInput);
      case "grep_script":
        return executeGrepScript(ctx, args as GrepScriptInput);
      case "find_node":
        return executeFindNode(ctx, args as FindNodeInput);
      case "read_entities":
        return executeReadEntities(ctx, args as ReadEntitiesInput);
      case "edit_script":
        return executeEditScript(ctx, args as EditScriptInput);
      case "edit_entity":
        return executeEditEntity(ctx, args as EditEntityInput);
      case "edit_entities":
        return executeEditEntities(ctx, args as EditEntitiesInput);
      default:
        return { ok: false, summary: `Unknown tool: ${toolName}` };
    }
  } catch (err) {
    return {
      ok: false,
      summary:
        err instanceof Error
          ? `${toolName} failed: ${err.message}`
          : `${toolName} failed`,
    };
  }
}
