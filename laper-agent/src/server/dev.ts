import { serve } from "@hono/node-server";

import { createLaperAgentDevApp } from "./app";
import { loadDevServerEnv } from "./load-env";

loadDevServerEnv();

const port = Number(process.env.PORT ?? process.env.LAPER_AGENT_PORT ?? 8090);
const app = createLaperAgentDevApp();

const hasLlmKey = Boolean(
  process.env.DEEPSEEK_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim(),
);

console.log(`laper-agent dev server http://127.0.0.1:${port}`);
console.log(`Chat API base (set NEXT_PUBLIC_LAPER_CHAT_URL): http://127.0.0.1:${port}`);
if (!hasLlmKey) {
  console.warn(
    "[laper-agent] DEEPSEEK_API_KEY is missing — POST /v1/chat will fail. Add it to the repo root .env.local and restart dev:agent.",
  );
}

serve({ fetch: app.fetch, port });
