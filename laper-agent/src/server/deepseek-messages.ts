import { convertToModelMessages, type ModelMessage, type UIMessage } from "ai";

import { sanitizeUiMessagesForModel } from "../chat/sanitize-ui-messages";

const SYSTEM_SEPARATOR = "\n\n---\n\n";

/**
 * Build messages for DeepSeek Chat Completions.
 *
 * Do not use role `system` or streamText's `system` option: @ai-sdk/openai treats
 * non-GPT models (including deepseek-chat) as "reasoning" and maps system →
 * `developer`, which DeepSeek rejects.
 */
export function buildDeepSeekMessages(
  systemPrompt: string,
  uiMessages: UIMessage[],
): ModelMessage[] {
  const converted = convertToModelMessages(sanitizeUiMessagesForModel(uiMessages));
  if (converted.length === 0) {
    return [{ role: "user", content: systemPrompt }];
  }

  const out: ModelMessage[] = [];
  let systemAttached = false;

  for (const msg of converted) {
    if (!systemAttached && msg.role === "user" && typeof msg.content === "string") {
      systemAttached = true;
      out.push({
        role: "user",
        content: `${systemPrompt}${SYSTEM_SEPARATOR}${msg.content}`,
      });
      continue;
    }
    out.push(msg);
  }

  if (!systemAttached) {
    out.unshift({
      role: "user",
      content: `[Instructions]\n${systemPrompt}`,
    });
  }

  return out;
}
