import { createScreenplayToolDefinitions } from "@laper/agent/tools";

import { createGetChatQuotaTool } from "./get-chat-quota.js";
import { createWorkspaceTools } from "./workspace-tools.js";

/** Server + client tool schemas for POST /v1/chat (client executes screenplay tools). */
export function createChatToolDefinitions(input: {
  userId: string;
  projectId: string;
  sessionId: string;
}) {
  return {
    ...createScreenplayToolDefinitions(),
    ...createWorkspaceTools(input),
    get_chat_quota: createGetChatQuotaTool(input.userId),
  };
}
