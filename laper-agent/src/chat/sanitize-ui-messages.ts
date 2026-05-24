import type { UIMessage } from "ai";

type UiPart = { type: string; toolCallId?: string };

function asParts(parts: UIMessage["parts"] | undefined): UiPart[] {
  return Array.isArray(parts) ? (parts as UiPart[]) : [];
}

function toolCallId(part: UiPart): string | undefined {
  return typeof part.toolCallId === "string" ? part.toolCallId : undefined;
}

function isToolCallPart(part: UiPart): boolean {
  return part.type === "tool-call";
}

function isToolResultPart(part: UiPart): boolean {
  if (part.type === "tool-result") return true;
  return part.type.startsWith("tool-") && part.type !== "tool-call";
}

/** Drop assistant tool-call parts that have no matching tool result in the thread. */
export function sanitizeUiMessagesForModel(messages: UIMessage[]): UIMessage[] {
  const satisfied = new Set<string>();
  for (const msg of messages) {
    for (const part of asParts(msg.parts)) {
      if (!isToolResultPart(part)) continue;
      const id = toolCallId(part);
      if (id) satisfied.add(id);
    }
  }

  const out: UIMessage[] = [];
  for (const msg of messages) {
    const parts = asParts(msg.parts);
    const filtered = parts.filter((part) => {
      if (!isToolCallPart(part)) return true;
      const id = toolCallId(part);
      return Boolean(id && satisfied.has(id));
    });
    if (filtered.length === 0) continue;
    if (filtered.length === parts.length) {
      out.push(msg);
      continue;
    }
    out.push({ ...msg, parts: filtered as UIMessage["parts"] });
  }
  return out;
}

/** Persisted history should not store orphan tool-call parts (results live client-side). */
export function stripToolCallsFromContent(content: unknown): unknown {
  if (!Array.isArray(content)) return content;
  const filtered = (content as UiPart[]).filter((part) => !isToolCallPart(part));
  return filtered;
}

export function contentHasModelText(content: unknown): boolean {
  if (typeof content === "string") return content.trim().length > 0;
  if (!Array.isArray(content)) return false;
  return (content as UiPart[]).some(
    (part) => part.type === "text" && String((part as { text?: string }).text ?? "").trim(),
  );
}
