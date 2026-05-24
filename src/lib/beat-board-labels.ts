/** Format minute value as production-style tick label, e.g. 0′, 5′. */
export function formatBeatMinuteTick(minutes: number): string {
  if (Number.isInteger(minutes)) return `${minutes}′`;
  return `${minutes.toFixed(1)}′`;
}

/** VirtualRuler label — minute ticks below 60′, hour ticks above (production we()). */
export function formatBeatRulerLabel(minutes: number, showHourLabel: boolean): string {
  if (!showHourLabel && minutes < 60) return `${Math.round(minutes)}′`;
  const hours = Math.floor(minutes / 60);
  const remainder = Math.round(minutes - hours * 60);
  if (remainder === 0) return `${hours}h`;
  return `${hours}h${String(remainder).padStart(2, "0")}′`;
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
