/** Fallback id when the plate node has no production `id` field. */
export function plateNodeId(index: number): string {
  return `n${index}`;
}

/** Prefer Slate/Plate element id (e.g. `9uXqegs7A5`); fall back to `n{index}`. */
export function resolvePlateNodeId(node: unknown, index: number): string {
  if (node && typeof node === "object" && "id" in node) {
    const id = (node as { id?: unknown }).id;
    if (typeof id === "string" && id.trim()) return id.trim();
  }
  return plateNodeId(index);
}

export function resolvePlateNodeIndex(
  nodes: unknown[],
  nodeId: string,
): number {
  const trimmed = nodeId.trim();
  const match = /^n(\d+)$/.exec(trimmed);
  if (match) {
    const idx = Number(match[1]);
    if (idx >= 0 && idx < nodes.length) return idx;
  }
  for (let i = 0; i < nodes.length; i++) {
    if (resolvePlateNodeId(nodes[i], i) === trimmed) return i;
  }
  return -1;
}
