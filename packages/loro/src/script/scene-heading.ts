export type ParsedSceneHeading = {
  locationType: "INT" | "EXT" | "INT_EXT";
  locationName: string;
  timeOfDay: string;
};

/** Parse "INT. DECK - NIGHT" style headings for the scene list. */
export function parseSceneHeading(heading: string): ParsedSceneHeading {
  const raw = heading.trim();
  const match = raw.match(
    /^(INT\.?\s*\/\s*EXT\.?|I\/E|INT\.?|EXT\.?)\s+(.+?)(?:\s*[-–—]\s*([A-Za-z]+))?$/i,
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
  if (typeToken.includes("INT") && typeToken.includes("EXT")) {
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
