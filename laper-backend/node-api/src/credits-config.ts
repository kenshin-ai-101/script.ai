/** Junior tier monthly AI allowance (tokens / credits), matches production. */
export const MONTHLY_AI_CREDITS = 4_000_000;

export const DAILY_AI_CREDITS = 10;

/** Balances below this are legacy wallet defaults, not remaining monthly pool. */
export const LEGACY_WALLET_BALANCE_THRESHOLD = 10_000;

export function currentMonthStartIsoShanghai(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}-01T00:00:00+08:00`;
}
