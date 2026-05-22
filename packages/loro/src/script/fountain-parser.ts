import type { ScreenplayBlockType } from "./screenplay-blocks";

type PlateChild = {
  type: string;
  children: { text: string }[];
};

function classifyLine(line: string): ScreenplayBlockType {
  const trimmed = line.trim();
  if (!trimmed) return "action";
  if (/^(INT\.|EXT\.|INT\/EXT\.|I\/E\.)/i.test(trimmed)) return "scene_heading";
  if (/^\(.+\)$/.test(trimmed)) return "parenthetical";
  if (/^[A-Z][A-Z0-9 .'\-()]+:$/.test(trimmed) && trimmed.length < 40) {
    return "transition";
  }
  if (
    trimmed === trimmed.toUpperCase() &&
    /^[A-Z][A-Z0-9 .'\-()]+$/.test(trimmed) &&
    trimmed.length < 40 &&
    !trimmed.startsWith("(")
  ) {
    return "character";
  }
  return "action";
}

/** Fountain-ish plain text → Plate root (heuristic). */
export function fountainToPlateRoot(text: string) {
  const lines = text.split("\n");
  const children: PlateChild[] = [];
  let pendingCharacter: string | null = null;

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      pendingCharacter = null;
      continue;
    }

    const type = classifyLine(line);
    if (type === "character") {
      pendingCharacter = line.trim();
      children.push({ type: "character", children: [{ text: pendingCharacter }] });
      continue;
    }

    if (pendingCharacter && type === "action" && !line.startsWith("(")) {
      children.push({ type: "dialogue", children: [{ text: line.trim() }] });
      continue;
    }

    pendingCharacter = null;
    children.push({ type, children: [{ text: line.trim() }] });
  }

  if (children.length === 0) {
    return {
      type: "root",
      children: [{ type: "action", children: [{ text: "" }] }],
    };
  }

  return { type: "root", children };
}
