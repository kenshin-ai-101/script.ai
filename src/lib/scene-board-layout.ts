import type { LoroScene } from "@/lib/laper-loro";

export const SCENE_CARD_WIDTH = 288;
/** Production scene-board card proportions: visual cover + compact action body. */
export const SCENE_CARD_SHELL_PADDING = 8;
export const SCENE_CARD_HEADER_HEIGHT = 150;
/** Matches SceneBoardCard body (min-h-[170px] + py-2). */
export const SCENE_CARD_BODY_HEIGHT = 178;
export const SCENE_CARD_HEIGHT =
  SCENE_CARD_SHELL_PADDING * 2 +
  SCENE_CARD_HEADER_HEIGHT +
  SCENE_CARD_BODY_HEIGHT;
const COLS = 4;
const PAD_X = 100;
const PAD_Y = 100;
const GAP_X = 40;
const GAP_Y = 42;

/** Default canvas position when scene has no saved x/y. */
export function sceneBoardPosition(
  scene: LoroScene,
  index: number,
): { x: number; y: number } {
  if (scene.x != null && scene.y != null) {
    return { x: scene.x, y: scene.y };
  }
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: PAD_X + col * (SCENE_CARD_WIDTH + GAP_X),
    y: PAD_Y + row * (SCENE_CARD_HEIGHT + GAP_Y),
  };
}

/** Auto-layout all scenes in script order, left-to-right rows like production. */
export function autoLayoutScenePositions(
  scenes: LoroScene[],
): LoroScene[] {
  return scenes.map((scene, index) => {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    return {
      ...scene,
      x: PAD_X + col * (SCENE_CARD_WIDTH + GAP_X),
      y: PAD_Y + row * (SCENE_CARD_HEIGHT + GAP_Y),
    };
  });
}

export function sceneBoardCanvasSize(positions: { x: number; y: number }[]) {
  const w = Math.max(
    900,
    ...positions.map((p) => p.x + SCENE_CARD_WIDTH + PAD_X),
  );
  const h = Math.max(
    600,
    ...positions.map((p) => p.y + SCENE_CARD_HEIGHT + PAD_Y),
  );
  return { width: w, height: h };
}
