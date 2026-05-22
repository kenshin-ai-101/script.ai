import type { ToolScriptNode } from "./types";

function nodeType(node: unknown): string | null {
  if (!node || typeof node !== "object") return null;
  if ("nodetype" in node && typeof (node as ToolScriptNode).nodetype === "string") {
    return (node as ToolScriptNode).nodetype;
  }
  if ("type" in node && typeof (node as { type?: string }).type === "string") {
    return (node as { type: string }).type;
  }
  return null;
}

/** Hollywood sandwich rule check for nodes about to be inserted (production Bs). */
export function validateHollywoodInsert(
  incoming: ToolScriptNode[],
  before: unknown | null,
  after: unknown | null,
): string | null {
  const seq: unknown[] = [];
  const beforeType = nodeType(before);
  if (beforeType === "character" || beforeType === "parenthetical") {
    seq.push(before);
  }
  for (const n of incoming) seq.push(n);
  const afterType = nodeType(after);
  if (afterType === "parenthetical" || afterType === "dialogue") {
    seq.push(after);
  }

  const offset =
    beforeType === "character" || beforeType === "parenthetical" ? 1 : 0;

  for (let i = offset; i < offset + incoming.length; i++) {
    const t = nodeType(seq[i]);
    if (t === "character") {
      const next = seq[i + 1];
      const nextType = nodeType(next);
      if (!next) {
        return `nodes[${i - offset}] character must be followed by dialogue or parenthetical`;
      }
      if (nextType === "dialogue") continue;
      if (nextType === "parenthetical") {
        const afterParen = nodeType(seq[i + 2]);
        if (afterParen !== "dialogue") {
          return `nodes[${i - offset}..${i - offset + 2}] character → parenthetical must be followed by dialogue`;
        }
        continue;
      }
      return `nodes[${i - offset}..${i - offset + 1}] character may only be followed by dialogue or parenthetical (got ${nextType})`;
    }
    if (t === "parenthetical") {
      const prevType = nodeType(seq[i - 1]);
      if (prevType !== "character") {
        return `nodes[${i - offset}] parenthetical must follow character`;
      }
    }
  }
  return null;
}
