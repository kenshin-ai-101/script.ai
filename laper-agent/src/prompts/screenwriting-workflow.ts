import { STORY_TO_SCREENPLAY_PIPELINE } from "./story-to-screenplay-pipeline";

/**
 * Production-style screenwriting copilot workflow.
 * Embedded in the system prompt so the model follows the same phases as chat.laper.ai.
 */
export const SCREENWRITING_WORKFLOW_PHASES = `
## Agent-initiated work (user does NOT type「看看现状」)

Tool steps and phrases like「我先看看…」「已查阅剧本大纲」are yours — run them when the task needs project/script state.
Do not ask「要不要我先看看剧本」.

${STORY_TO_SCREENPLAY_PIPELINE}

## Other requests (after pipeline or standalone)

### Dramatization / romance / less documentary
- read_script full + entities if stale
- State problem + 3–5 core change ideas, then edit_script scene-by-scene

### Beats
- read_script full → edit_entities upsert_beats → replan_beat_timing if needed
- Polish beat names as hooks; keep timing unless user asks to replan

### Iteration
- Re-read affected scope, apply tools, short summary
`.trim();
