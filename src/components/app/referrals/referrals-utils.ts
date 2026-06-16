import type { InviteeRecord } from "@laper/api-client";

export type ReferralRangeKey = "24h" | "7d" | "30d" | "lifetime";

export const REFERRAL_RANGES: {
  key: ReferralRangeKey;
  days: number | null;
}[] = [
  { key: "24h", days: 1 },
  { key: "7d", days: 7 },
  { key: "30d", days: 30 },
  { key: "lifetime", days: null },
];

export const CREDITS_PER_REFERRAL = 100;

export function filterInviteesByDays(
  invitees: InviteeRecord[],
  days: number | null,
): InviteeRecord[] {
  if (days == null) return invitees;
  const cutoff = Date.now() - days * 86_400_000;
  return invitees.filter((row) => {
    const ts = Date.parse(row.invitedAt);
    return Number.isFinite(ts) && ts >= cutoff;
  });
}

export function chartRangeDays(range: ReferralRangeKey): number {
  const match = REFERRAL_RANGES.find((r) => r.key === range);
  return match?.days ?? 30;
}

export function buildCumulativeSeries(
  invitees: InviteeRecord[],
  rangeDays: number,
): number[] {
  const now = Date.now();
  const buckets = new Array(rangeDays).fill(0);
  for (const row of invitees) {
    const ts = Date.parse(row.invitedAt);
    if (!Number.isFinite(ts)) continue;
    const index = rangeDays - 1 - Math.floor((now - ts) / 86_400_000);
    if (index >= 0 && index < rangeDays) buckets[index] += 1;
  }
  let total = 0;
  return buckets.map((count) => {
    total += count;
    return total;
  });
}

export function formatChartTickLabel(
  daysAgo: number,
  locale: "zh" | "en",
): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const month = date.toLocaleDateString(locale === "zh" ? "zh-CN" : "en-US", {
    month: "short",
  });
  const day = date.getDate();
  return locale === "zh" ? `${month}${day}日` : `${month} ${day}`;
}

export function formatRegisteredAt(
  value: string,
  locale: "zh" | "en",
): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  const labels =
    locale === "zh"
      ? {
          justNow: "刚刚",
          seconds: (n: number) => `${n}秒前`,
          minutes: (n: number) => `${n}分钟前`,
          hours: (n: number) => `${n}小时前`,
          days: (n: number) => `${n}天前`,
        }
      : {
          justNow: "just now",
          seconds: (n: number) => `${n} second${n > 1 ? "s" : ""} ago`,
          minutes: (n: number) => `${n} minute${n > 1 ? "s" : ""} ago`,
          hours: (n: number) => `${n} hour${n > 1 ? "s" : ""} ago`,
          days: (n: number) => `${n} day${n > 1 ? "s" : ""} ago`,
        };

  if (seconds < 60) return seconds < 10 ? labels.justNow : labels.seconds(seconds);
  if (minutes < 60) return labels.minutes(minutes);
  if (hours < 24) return labels.hours(hours);
  if (days < 30) return labels.days(days);

  return date.toLocaleDateString(locale === "zh" ? "zh-CN" : undefined);
}

export function appOrigin(): string {
  if (typeof window !== "undefined") {
    return window.location.origin.replace(/\/$/, "");
  }
  const env = process.env.NEXT_PUBLIC_APP_URL?.trim();
  return env ? env.replace(/\/$/, "") : "https://laper.ai";
}

export function appHostLabel(): string {
  return appOrigin().replace(/^https?:\/\//, "");
}
