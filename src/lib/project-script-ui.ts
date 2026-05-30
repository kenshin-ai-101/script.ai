export type ScriptViewMode = "script" | "outline" | "cover";
export type ScriptFormat = "hollywood" | "asian";
export type PaginationMode = "normal" | "page" | "speed";

const VIEW_KEY = (projectId: string) => `laper:project:${projectId}:viewMode`;
const FORMAT_KEY = (projectId: string) => `laper:project:${projectId}:scriptFormat`;
const PAGINATION_KEY = (projectId: string) =>
  `laper:project:${projectId}:paginationMode`;

export function loadScriptViewMode(projectId: string): ScriptViewMode {
  if (typeof window === "undefined") return "script";
  const raw = window.localStorage.getItem(VIEW_KEY(projectId));
  if (raw === "cover" || raw === "outline") return raw;
  return "script";
}

export function saveScriptViewMode(projectId: string, mode: ScriptViewMode) {
  window.localStorage.setItem(VIEW_KEY(projectId), mode);
}

export function loadScriptFormat(projectId: string): ScriptFormat {
  if (typeof window === "undefined") return "hollywood";
  const raw = window.localStorage.getItem(FORMAT_KEY(projectId));
  return raw === "asian" ? "asian" : "hollywood";
}

export function saveScriptFormat(projectId: string, format: ScriptFormat) {
  window.localStorage.setItem(FORMAT_KEY(projectId), format);
}

export function loadPaginationMode(projectId: string): PaginationMode {
  if (typeof window === "undefined") return "page";
  const raw = window.localStorage.getItem(PAGINATION_KEY(projectId));
  if (raw === "normal" || raw === "speed") return raw;
  return "page";
}

export function savePaginationMode(projectId: string, mode: PaginationMode) {
  window.localStorage.setItem(PAGINATION_KEY(projectId), mode);
}

export type ParsedSceneHeading = {
  locationType: "INT" | "EXT" | "INT_EXT" | "EXT_INT";
  locationName: string;
  timeOfDay: string;
};

/** Parse "INT. DECK - NIGHT" style headings for the scene list (production MB row). */
export function parseSceneHeading(heading: string): ParsedSceneHeading {
  const raw = heading.trim();
  const match = raw.match(
    /^(INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\/E|INT\.?|EXT\.?)\s+(.+?)(?:\s*[-–—]\s*([A-Za-z\s]+))?$/i,
  );

  if (!match) {
    return {
      locationType: "INT",
      locationName: raw || "—",
      timeOfDay: "DAY",
    };
  }

  const typeToken = match[1].toUpperCase().replace(/\s/g, "");
  let locationType: ParsedSceneHeading["locationType"] = "INT";
  if (/^EXT.*INT/.test(typeToken) || typeToken === "EXT/INT") {
    locationType = "EXT_INT";
  } else if (typeToken.includes("INT") && typeToken.includes("EXT")) {
    locationType = "INT_EXT";
  } else if (typeToken.startsWith("EXT")) {
    locationType = "EXT";
  }

  return {
    locationType,
    locationName: (match[2] ?? raw).trim() || "—",
    timeOfDay: (match[3] ?? "DAY").trim().toUpperCase(),
  };
}

function locationTypeToken(type: ParsedSceneHeading["locationType"]) {
  if (type === "EXT") return "EXT";
  if (type === "INT_EXT") return "INT./EXT.";
  if (type === "EXT_INT") return "EXT./INT.";
  return "INT";
}

/** Build production-style scene heading line from parsed parts. */
export function formatSceneHeading(parts: ParsedSceneHeading) {
  const loc = parts.locationName.trim() || "LOCATION";
  const time = parts.timeOfDay.trim() || "DAY";
  return `${locationTypeToken(parts.locationType)} ${loc} - ${time}`;
}
