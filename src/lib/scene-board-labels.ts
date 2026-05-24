import {
  LOCATION_TYPE,
  TIME_OF_DAY,
  type LoroScene,
} from "@/lib/laper-loro";

const TRAILING_TIME_RE =
  /\s*[-–—]?\s*(日|夜|晨|暮|黄昏|黎明|DAY|NIGHT|MORNING|EVENING|NOON|DUSK|DAWN|DÍA|NOCHE|MAÑANA|TARDE|ATARDECER|AMANECER)\s*$/iu;

/** Time-of-day values shown in production scene edit selects. */
export const SCENE_EDIT_TIME_OPTIONS = [
  TIME_OF_DAY.DAY,
  TIME_OF_DAY.NIGHT,
  TIME_OF_DAY.DUSK,
  TIME_OF_DAY.DAWN,
] as const;

/** Scene name without a trailing localized time suffix (avoids "日 日" in the header). */
export function sceneBoardBaseName(name: string, fallbackIndex: number): string {
  const raw = name.trim() || `Scene ${fallbackIndex + 1}`;
  const stripped = raw.replace(TRAILING_TIME_RE, "").trim();
  return stripped || raw;
}

export function sceneBoardHeaderCaption(
  name: string,
  fallbackIndex: number,
  timeShort: string,
): string {
  const base = sceneBoardBaseName(name, fallbackIndex);
  return `${base} - ${timeShort}`;
}

/** Production white-body heading, e.g. INT. 北京地铁10号线 - DAY */
export function sceneBoardMetaLine(
  scene: LoroScene,
  fallbackIndex: number,
  timeShort: string,
): string {
  void timeShort;
  const type = scene.locationType ?? LOCATION_TYPE.INT;
  const prefix =
    type === LOCATION_TYPE.EXT
      ? "EXT."
      : type === LOCATION_TYPE.INT_EXT
        ? "INT./EXT."
        : "INT.";
  const base = sceneBoardBaseName(
    scene.name?.trim() || `Scene ${fallbackIndex + 1}`,
    fallbackIndex,
  );
  const tod = scene.timeOfDay ?? TIME_OF_DAY.DAY;
  return `${prefix} ${base} - ${tod}`;
}

/** Production edit-sheet heading (uses full scene name, may repeat time like online). */
export function sceneEditMetaLine(
  scene: LoroScene,
  fallbackIndex: number,
  timeShort: string,
): string {
  const type = scene.locationType ?? LOCATION_TYPE.INT;
  const prefix =
    type === LOCATION_TYPE.EXT
      ? "EXT."
      : type === LOCATION_TYPE.INT_EXT
        ? "INT./EXT."
        : "INT.";
  const name = scene.name?.trim() || `Scene ${fallbackIndex + 1}`;
  const tod = scene.timeOfDay ?? TIME_OF_DAY.DAY;
  return `${prefix} ${name} - ${timeShort} - ${tod}`;
}

/** Storyboard column header, e.g. INT. 陈寻公寓 - DAY */
export function sceneStoryboardColumnTitle(
  scene: LoroScene,
  fallbackIndex: number,
): string {
  const type = scene.locationType ?? LOCATION_TYPE.INT;
  const prefix =
    type === LOCATION_TYPE.EXT
      ? "EXT."
      : type === LOCATION_TYPE.INT_EXT
        ? "INT./EXT."
        : "INT.";
  const base = sceneBoardBaseName(
    scene.name?.trim() || `Scene ${fallbackIndex + 1}`,
    fallbackIndex,
  );
  const tod = scene.timeOfDay ?? TIME_OF_DAY.DAY;
  return `${prefix} ${base} - ${tod}`;
}
