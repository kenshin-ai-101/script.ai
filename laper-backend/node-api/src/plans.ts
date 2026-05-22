export type PlanId = "junior" | "senior" | "master";

export type PlanConfig = {
  id: PlanId;
  priceMonth: number;
  popular: boolean;
};

/** Production laper.ai plan tiers (USD / month) */
export const PLANS: PlanConfig[] = [
  { id: "junior", priceMonth: 0, popular: false },
  { id: "senior", priceMonth: 20, popular: true },
  { id: "master", priceMonth: 100, popular: false },
];

export function formatPlanPrice(amount: number, currency = "USD") {
  if (amount === 0) return currency === "USD" ? "$0" : "¥0";
  return currency === "USD" ? `$${amount}` : `¥${amount}`;
}
