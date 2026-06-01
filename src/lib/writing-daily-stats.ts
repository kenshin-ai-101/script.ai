export type DailyStatEntry = {
  words: number;
  duration: number;
  peakWpm: number;
  avgWpm: number;
  sessions: number;
  totalAICompletions?: number;
};

export type DailyStatsStore = Record<string, DailyStatEntry>;

export type SevenDayPoint = DailyStatEntry & {
  date: string;
  label: string;
  dayOfMonth: number;
};

export type HeatmapDay = {
  date: string;
  words: number;
  dayOfWeek: number;
};

export type WritingStatsSummary = {
  totalWords: number;
  totalDuration: number;
  totalSessions: number;
  avgDailyWords: number;
  bestDay: { date: string | null; words: number };
  longestStreak: number;
  currentStreak: number;
  activeDays: number;
  totalDays: number;
  totalAICompletions: number;
};

const STORAGE_KEY = "laper_daily_stats";
const DAILY_STATS_EVENT = "laper:daily-stats";
const SESSION_GAP_MS = 5 * 60 * 1000;
const MAX_TRACKED_EDIT_GAP_MS = 60 * 1000;

const EMPTY_DAY: DailyStatEntry = {
  words: 0,
  duration: 0,
  peakWpm: 0,
  avgWpm: 0,
  sessions: 0,
  totalAICompletions: 0,
};

export function dateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function readDailyStats(): DailyStatsStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as DailyStatsStore;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function writeDailyStats(store: DailyStatsStore): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function getTodayStats(): DailyStatEntry {
  return readDailyStats()[dateKey()] ?? { ...EMPTY_DAY };
}

function dispatchDailyStatsEvent(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(DAILY_STATS_EVENT));
}

function textFromNode(node: unknown): string {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textFromNode).join("\n");
  if (typeof node === "object") {
    const record = node as Record<string, unknown>;
    if (typeof record.text === "string") return record.text;
    if (record.children) return textFromNode(record.children);
  }
  return "";
}

export function countWritingWords(node: unknown): number {
  const text = textFromNode(node);
  const tokens = text.match(
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]|[\p{L}\p{N}]+(?:['’_-][\p{L}\p{N}]+)*/gu,
  );
  return tokens?.length ?? 0;
}

export function recordWritingStatsDelta({
  previousWordCount,
  nextWordCount,
  now = Date.now(),
  previousEditAt,
}: {
  previousWordCount: number;
  nextWordCount: number;
  now?: number;
  previousEditAt?: number | null;
}): number {
  const addedWords = Math.max(0, nextWordCount - previousWordCount);
  if (addedWords === 0) return now;

  const store = readDailyStats();
  const key = dateKey(new Date(now));
  const current = store[key] ?? { ...EMPTY_DAY };
  const gapMs = previousEditAt ? now - previousEditAt : null;
  const startsSession = gapMs == null || gapMs > SESSION_GAP_MS;
  const durationDelta =
    gapMs == null || gapMs > SESSION_GAP_MS
      ? 1
      : Math.round(Math.min(gapMs, MAX_TRACKED_EDIT_GAP_MS) / 60000);
  const peakWpm =
    durationDelta > 0 ? Math.round(addedWords / durationDelta) : addedWords;
  const nextDuration = current.duration + durationDelta;
  const nextWords = current.words + addedWords;

  store[key] = {
    ...current,
    words: nextWords,
    duration: nextDuration,
    peakWpm: Math.max(current.peakWpm || 0, peakWpm),
    avgWpm: nextDuration > 0 ? Math.round(nextWords / nextDuration) : 0,
    sessions: current.sessions + (startsSession ? 1 : 0),
    totalAICompletions: current.totalAICompletions || 0,
  };

  writeDailyStats(store);
  dispatchDailyStatsEvent();
  return now;
}

function weekdayLabel(date: Date, locale: string): string {
  return date.toLocaleDateString(locale, { weekday: "short" });
}

export function buildSevenDayData(locale: string): SevenDayPoint[] {
  const store = readDailyStats();
  const today = new Date();
  const points: SevenDayPoint[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(today);
    day.setDate(day.getDate() - offset);
    const key = dateKey(day);
    const entry = store[key] ?? EMPTY_DAY;
    points.push({
      date: key,
      label: weekdayLabel(day, locale),
      dayOfMonth: day.getDate(),
      ...entry,
    });
  }

  return points;
}

export function buildWritingStatsSummary(): WritingStatsSummary {
  const store = readDailyStats();
  const keys = Object.keys(store).sort();

  let totalWords = 0;
  let totalDuration = 0;
  let totalSessions = 0;
  let totalAICompletions = 0;
  let bestDay: { date: string | null; words: number } = { date: null, words: 0 };
  let currentStreak = 0;
  let longestStreak = 0;
  let runningStreak = 0;
  let previousActiveDate: string | null = null;

  for (const key of keys) {
    const entry = store[key];
    totalWords += entry.words || 0;
    totalDuration += entry.duration || 0;
    totalSessions += entry.sessions || 0;
    totalAICompletions += entry.totalAICompletions || 0;

    if ((entry.words || 0) > bestDay.words) {
      bestDay = { date: key, words: entry.words || 0 };
    }

    if ((entry.words || 0) > 0) {
      if (previousActiveDate) {
        const [py, pm, pd] = previousActiveDate.split("-").map(Number);
        const [cy, cm, cd] = key.split("-").map(Number);
        const prev = new Date(py, pm - 1, pd);
        const curr = new Date(cy, cm - 1, cd);
        const diffDays = (curr.getTime() - prev.getTime()) / 86_400_000;
        runningStreak = diffDays === 1 ? runningStreak + 1 : 1;
      } else {
        runningStreak = 1;
      }
      longestStreak = Math.max(longestStreak, runningStreak);
      previousActiveDate = key;
    }
  }

  if (previousActiveDate === dateKey()) {
    currentStreak = runningStreak;
  } else {
    currentStreak = 0;
  }

  const activeDays = keys.filter((key) => (store[key]?.words || 0) > 0).length;
  const avgDailyWords = activeDays > 0 ? Math.round(totalWords / activeDays) : 0;

  return {
    totalWords,
    totalDuration,
    totalSessions,
    avgDailyWords,
    bestDay,
    longestStreak,
    currentStreak,
    activeDays,
    totalDays: keys.length,
    totalAICompletions,
  };
}

export function buildHeatmapData(days = 84): HeatmapDay[] {
  const store = readDailyStats();
  const today = new Date();
  const leadingPad = (6 - today.getDay() + 7) % 7;
  const points: HeatmapDay[] = [];

  for (let offset = days - 1; offset >= -leadingPad; offset -= 1) {
    const day = new Date(today);
    day.setDate(day.getDate() - offset);
    const key = dateKey(day);
    const entry = store[key];
    points.push({
      date: key,
      words: entry?.words || 0,
      dayOfWeek: day.getDay(),
    });
  }

  const firstDayOfWeek = points[0]?.dayOfWeek ?? 0;
  if (firstDayOfWeek !== 0) {
    for (let pad = 0; pad < firstDayOfWeek; pad += 1) {
      points.unshift({ date: "", words: 0, dayOfWeek: pad });
    }
  }

  return points;
}

export const HEATMAP_COLORS = [
  "#ebedf0",
  "#9be9a8",
  "#40c463",
  "#30a14e",
  "#216e39",
] as const;

export function heatmapColor(words: number, maxWords: number): string {
  if (words === 0) return HEATMAP_COLORS[0];
  const ratio = words / Math.max(maxWords, 1);
  if (ratio < 0.25) return HEATMAP_COLORS[1];
  if (ratio < 0.5) return HEATMAP_COLORS[2];
  if (ratio < 0.75) return HEATMAP_COLORS[3];
  return HEATMAP_COLORS[4];
}
