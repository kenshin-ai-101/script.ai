/** Production script card size: 180px wide, A4 aspect ratio. */
export const SCRIPT_CARD_WIDTH_PX = 180;
export const SCRIPT_CARD_HEIGHT_PX = SCRIPT_CARD_WIDTH_PX / (210 / 297);

export const PROJECT_CARD_GRID_STYLE = {
  display: "grid",
  gridTemplateColumns: `repeat(auto-fill, ${SCRIPT_CARD_WIDTH_PX}px)`,
  gap: "1.5rem",
} as const;
