/** Extract plain text from Plate / Slate JSON (matches production `my()` helper). */
export function extractPlateText(node: unknown): string {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) {
    return node.map(extractPlateText).join("");
  }
  if (typeof node === "object") {
    const record = node as Record<string, unknown>;
    if (typeof record.text === "string") return record.text;
    if (record.children) return extractPlateText(record.children);
  }
  return "";
}

/** Minimal Plate root for plain-text screenplay in `plateScript` (production block types). */
export function plainTextToPlateRoot(text: string) {
  const lines = text.split("\n");
  return {
    type: "root",
    children: lines.map((line) => ({
      type: line.trim() ? "action" : "paragraph",
      children: [{ text: line }],
    })),
  };
}
