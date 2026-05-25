/** Production custom events (`plate:character:open`, etc.). */

export type ScreenplaySelectorKind =
  | "character"
  | "scene_heading"
  | "transition";

const EVENT_BY_KIND: Record<ScreenplaySelectorKind, string> = {
  character: "plate:character:open",
  scene_heading: "plate:scene_heading:open",
  transition: "plate:transition:open",
};

export function dispatchScreenplaySelectorOpen(
  kind: ScreenplaySelectorKind,
  path: number[],
) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(EVENT_BY_KIND[kind], {
      detail: { path: path.join(",") },
    }),
  );
}

export function pathKey(path: number[]) {
  return path.join(",");
}

export function parsePathKey(key: string | undefined): number[] | null {
  if (!key) return null;
  const parts = key.split(",").map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return null;
  return parts;
}
