/** Format minute value as production-style tick label, e.g. 0′, 5′. */
export function formatBeatMinuteTick(minutes: number): string {
  if (Number.isInteger(minutes)) return `${minutes}′`;
  return `${minutes.toFixed(1)}′`;
}

/** Duration badge, e.g. 4m. */
export function formatBeatDurationBadge(minutes: number): string {
  const rounded = Math.round(minutes * 10) / 10;
  if (Number.isInteger(rounded)) return `${rounded}m`;
  return `${rounded}m`;
}

/** Range label for cards, e.g. 0′ - 3′. */
export function formatBeatTimeRange(start: number, end: number): string {
  return `${formatBeatMinuteTick(start)} - ${formatBeatMinuteTick(end)}`;
}
