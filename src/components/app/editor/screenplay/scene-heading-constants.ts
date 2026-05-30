/** Production `ho` / `Ue` location-type tokens on scene heading blocks. */
export const SCENE_LOCATION_TYPE = {
  INT: "INT.",
  EXT: "EXT.",
  INT_EXT: "INT./EXT.",
  EXT_INT: "EXT./INT.",
} as const;

export type SceneLocationType =
  (typeof SCENE_LOCATION_TYPE)[keyof typeof SCENE_LOCATION_TYPE];

/** Production `nr` / `ye` time-of-day values. */
export const SCENE_TIME_OF_DAY = {
  DAY: "DAY",
  NIGHT: "NIGHT",
  NOON: "NOON",
  DAWN: "DAWN",
  DUSK: "DUSK",
  CONTINUOUS: "CONTINUOUS",
  LATER: "LATER",
  MOMENTS_LATER: "MOMENTS LATER",
  SAME: "SAME",
} as const;

export type SceneTimeOfDay =
  (typeof SCENE_TIME_OF_DAY)[keyof typeof SCENE_TIME_OF_DAY];

export const DEFAULT_SCENE_LOCATION_TYPE = SCENE_LOCATION_TYPE.INT;
export const DEFAULT_SCENE_LOCATION_NAME = "location";
export const DEFAULT_SCENE_TIME_OF_DAY = SCENE_TIME_OF_DAY.DAY;

export const SCENE_LOCATION_TYPE_OPTIONS: SceneLocationType[] = [
  SCENE_LOCATION_TYPE.INT,
  SCENE_LOCATION_TYPE.EXT,
  SCENE_LOCATION_TYPE.INT_EXT,
  SCENE_LOCATION_TYPE.EXT_INT,
];

export const SCENE_TIME_OF_DAY_OPTIONS: SceneTimeOfDay[] = [
  SCENE_TIME_OF_DAY.DAY,
  SCENE_TIME_OF_DAY.NIGHT,
  SCENE_TIME_OF_DAY.NOON,
  SCENE_TIME_OF_DAY.DAWN,
  SCENE_TIME_OF_DAY.DUSK,
  SCENE_TIME_OF_DAY.CONTINUOUS,
  SCENE_TIME_OF_DAY.LATER,
  SCENE_TIME_OF_DAY.MOMENTS_LATER,
  SCENE_TIME_OF_DAY.SAME,
];

export type SceneHeadingSelectorStep = "locationType" | "location" | "timeOfDay";

export function formatSceneHeadingLine(parts: {
  locationType?: string | null;
  locationName?: string | null;
  timeOfDay?: string | null;
}) {
  const type = parts.locationType ?? DEFAULT_SCENE_LOCATION_TYPE;
  const loc = parts.locationName?.trim() || DEFAULT_SCENE_LOCATION_NAME;
  const time = parts.timeOfDay ?? DEFAULT_SCENE_TIME_OF_DAY;
  return `${type} ${loc} - ${time}`;
}
