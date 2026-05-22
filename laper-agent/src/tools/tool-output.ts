import type { ToolResult } from "./types";

/** Shape persisted by chat.laper.ai on tool parts (`output` field). */
export function toolOutputForModel(result: ToolResult): unknown {
  if (result.ok) {
    return result.data ?? { ok: true };
  }
  return { error: result.summary };
}
