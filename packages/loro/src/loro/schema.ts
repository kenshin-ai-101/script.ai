/** Production Loro schema keys (from laper.ai bundle). */

export const LORO_ROOT_PROJECT = "project";
export const LORO_ROOT_EPISODES = "episodes";
/** Production root field (alongside `project` / `episodes`). */
export const LORO_ROOT_ACTIVE_EPISODE = "activeEpisodeId";

export const LORO_PROJECT = {
  CHARACTERS: "characters",
  CHARACTER_RELATIONS: "characterRelationsData",
  LOCATIONS: "locations",
  LOCATION_GROUPS: "locationGroups",
  PROPS: "props",
  META: "meta",
} as const;

export const LORO_EPISODE = {
  ID: "id",
  TITLE: "title",
  ORDER: "order",
  DURATION: "duration",
  BEATS: "beats",
  BEATS_ORDER: "beatsOrder",
  SCENES: "scenes",
  STORYBOARD_DATA: "storyboardData",
  INSPIRATION_CARDS: "inspirationCards",
  STORY_OUTLINE: "storyOutline",
  PLATE_SCRIPT: "plateScript",
  /** Legacy local JSON plate stored before full container migration. */
  PLATE_SCRIPT_JSON: "plateScriptJson",
  LAST_STATE: "lastState",
} as const;

export const LORO_META = {
  PROJECT_ID: "projectId",
  PROJECT_TITLE: "projectTitle",
  PROJECT_DESCRIPTION: "projectDescription",
  PROJECT_AUTHOR: "projectAuthor",
  PROJECT_GENRE: "projectGenre",
  PROJECT_TYPE: "projectType",
  PROJECT_DURATION: "projectDuration",
  PROJECT_SYNOPSIS: "projectSynopsis",
  PROJECT_POSTER: "projectPoster",
  COVER_DATE: "coverDate",
  COVER_CONTACT: "coverContact",
  COVER_DRAFT_INFO: "coverDraftInfo",
  CREATED_AT: "createdAt",
  UPDATED_AT: "updatedAt",
  SCHEMA_VERSION: "schemaVersion",
  HAS_CONTENT: "hasContent",
  ACTIVE_EPISODE_ID: "activeEpisodeId",
} as const;

export const LORO_SCHEMA_VERSION = "2.0.0";

export const LOCATION_TYPE = {
  INT: "INT",
  EXT: "EXT",
  INT_EXT: "INT_EXT",
  EXT_INT: "EXT_INT",
} as const;

export type LocationType = (typeof LOCATION_TYPE)[keyof typeof LOCATION_TYPE];

export const TIME_OF_DAY = {
  DAY: "DAY",
  NIGHT: "NIGHT",
  NOON: "NOON",
  DUSK: "DUSK",
  DAWN: "DAWN",
  CONTINUOUS: "CONTINUOUS",
  LATER: "LATER",
  MOMENTS_LATER: "MOMENTS LATER",
  SAME: "SAME",
} as const;

export type TimeOfDay = (typeof TIME_OF_DAY)[keyof typeof TIME_OF_DAY];

export type LoroScene = {
  id: string;
  name: string;
  /** Zero-based order in the screenplay/storyline. */
  order?: number;
  locationId?: string;
  locationType?: LocationType;
  timeOfDay?: TimeOfDay;
  description?: string;
  artRequirements?: string;
  stillImage?: string;
  x?: number;
  y?: number;
};

export const SHOT_SIZE = {
  EWS: "EWS",
  WS: "WS",
  LS: "LS",
  FS: "FS",
  MS: "MS",
  MCU: "MCU",
  CU: "CU",
  ECU: "ECU",
} as const;

export type ShotSize = (typeof SHOT_SIZE)[keyof typeof SHOT_SIZE];

export const SHOT_MOVEMENT = {
  STATIC: "static",
  PAN: "pan",
  TILT: "tilt",
  DOLLY: "dolly",
  TRACK: "track",
  CRANE: "crane",
  HANDHELD: "handheld",
} as const;

export type ShotMovement = (typeof SHOT_MOVEMENT)[keyof typeof SHOT_MOVEMENT];

export const SHOT_ANGLE = {
  EYE: "eye",
  HIGH: "high",
  LOW: "low",
  DUTCH: "dutch",
} as const;

export type ShotAngle = (typeof SHOT_ANGLE)[keyof typeof SHOT_ANGLE];

export type LoroShot = {
  id: string;
  sceneId: string;
  order?: number;
  shotNumber?: string;
  size?: ShotSize | string;
  angle?: string;
  movement?: ShotMovement | string;
  lens?: string;
  duration?: number;
  description?: string;
  storyboardImage?: string;
  sketchPathsJson?: string;
};

export type LoroBeat = {
  id: string;
  name: string;
  description?: string;
  startTime: number;
  endTime: number;
  color?: string;
};

export type LoroInspiration = {
  id: string;
  userId?: string;
  content?: string;
  attachmentType?: string;
  attachmentPaths?: string[];
};

export type LoroInspirationCard = {
  id: string;
  timestamp: number;
  beatId?: string;
  inspirations: LoroInspiration[];
  x?: number;
  y?: number;
};

export type LoroCharacter = {
  id: string;
  name: string;
  gender?: string;
  occupation?: string;
  age?: string;
  bio?: string;
  color?: string;
  /** Generated or uploaded character portrait URL/data URL. */
  avatar?: string;
  imageNote?: string;
  x?: number;
  y?: number;
};

/** Directed edge between two characters (stored under `characterRelationsData`). */
export type LoroCharacterRelation = {
  id: string;
  source: string;
  target: string;
  sourceToTarget?: string;
  targetToSource?: string;
  description?: string;
};

export const SCOUT_STATUS = {
  PENDING: "pending",
  SCOUTED: "scouted",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;

export type ScoutStatus = (typeof SCOUT_STATUS)[keyof typeof SCOUT_STATUS];

export type LoroLocation = {
  id: string;
  name: string;
  description?: string;
  address?: string;
  scoutingImage?: string;
  scoutStatus?: ScoutStatus;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  rentalFeePerDay?: number;
  deposit?: number;
  currency?: string;
  availabilityStart?: string;
  availabilityEnd?: string;
  preferredHours?: string;
  notes?: string;
  groupId?: string;
  x?: number;
  y?: number;
};

export type LoroLocationGroup = {
  id: string;
  name: string;
  description?: string;
  color?: string;
  x?: number;
  y?: number;
};

export type LoroProp = {
  id: string;
  name: string;
  category?: string;
  description?: string;
  color?: string;
  imageNote?: string;
};

export type ProjectCoverMeta = {
  projectTitle?: string;
  projectDescription?: string;
  projectAuthor?: string;
  projectGenre?: string;
  projectSynopsis?: string;
  coverDate?: string;
  coverContact?: string;
  coverDraftInfo?: string;
};

export type LoroEpisodeSummary = {
  id: string;
  title: string;
  order: number;
  duration: number;
};
