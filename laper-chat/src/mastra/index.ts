import { Mastra } from "@mastra/core";

import { scriptAgent } from "./agents/script-agent.js";

export const mastra = new Mastra({
  agents: {
    "script-agent": scriptAgent,
  },
});
