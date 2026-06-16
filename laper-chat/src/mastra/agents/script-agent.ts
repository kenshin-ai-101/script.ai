import { Agent } from "@mastra/core/agent";
import { createOpenAI } from "@ai-sdk/openai";

import { loadScriptAgentInstructions } from "./load-script-agent-instructions.js";

function getDeepSeekModel() {
  const apiKey =
    process.env.DEEPSEEK_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Set DEEPSEEK_API_KEY (or OPENAI_API_KEY) in the repo root .env.local",
    );
  }
  const baseURL =
    process.env.DEEPSEEK_BASE_URL ??
    process.env.OPENAI_BASE_URL ??
    "https://api.deepseek.com";
  const openai = createOpenAI({ apiKey, baseURL });
  return openai.chat(process.env.DEEPSEEK_MODEL ?? "deepseek-chat");
}

/** Production-aligned script-agent (instructions synced from chat.laper.ai). */
export const scriptAgent = new Agent({
  id: "script-agent",
  name: "Script 剧本助理",
  description:
    "中文/多语好莱坞剧本编辑助理 · 客户端胖工具 + server-side 配额查询",
  instructions: loadScriptAgentInstructions(),
  model: getDeepSeekModel(),
});
