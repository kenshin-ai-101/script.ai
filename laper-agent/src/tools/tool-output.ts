import type { ToolResult } from "./types";

/** Shape persisted by chat.laper.ai on tool parts (`output` field). */
export function toolOutputForModel(result: ToolResult): unknown {
  if (result.ok) {
    return {
      ok: true,
      summary: result.summary,
      ...(result.data && typeof result.data === "object"
        ? (result.data as Record<string, unknown>)
        : { data: result.data }),
    };
  }
  return { ok: false, error: result.summary };
}
