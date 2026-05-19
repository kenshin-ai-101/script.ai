"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatPlanPrice } from "@/lib/plans";
import type { PlanId } from "@/lib/plans";

export type PlanCardPlan = {
  id: PlanId;
  name: string;
  description: string;
  priceMonth: number;
  priceLabel: string;
  popular?: boolean;
  betaBadge?: string;
  upsellLeadIn?: string;
  features: string[];
  buttonText: string;
};

function planButtonVariant(id: PlanId): "secondary" | "foreground" | "prismatic" {
  if (id === "junior") return "secondary";
  if (id === "master") return "prismatic";
  return "foreground";
}

export function PlanCard({
  plan,
  index = 0,
  onSelect,
}: {
  plan: PlanCardPlan;
  index?: number;
  onSelect: (id: PlanId) => void;
}) {
  const popular = plan.popular;
  const cardStyle = popular
    ? {
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--primary) 8%, transparent) 0%, transparent 35%), radial-gradient(140% 90% at 100% 0%, color-mix(in srgb, var(--primary) 18%, transparent) 0%, color-mix(in srgb, var(--primary) 5%, transparent) 45%, var(--background) 100%)",
        boxShadow:
          "var(--shadow-lg), inset 0 1px 0 0 color-mix(in srgb, var(--primary) 28%, transparent), inset 0 -1px 0 0 rgba(0, 0, 0, 0.04)",
      }
    : {
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--foreground) 4%, transparent) 0%, transparent 30%), var(--background)",
        boxShadow:
          "var(--shadow-lg), inset 0 1px 0 0 rgba(255, 255, 255, 0.08), inset 0 -1px 0 0 rgba(0, 0, 0, 0.04)",
      };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      whileHover={{ scale: 1.01 }}
      className={`relative flex min-h-[540px] flex-col overflow-hidden rounded-3xl border px-4 pt-6 pb-4 backdrop-blur-xl ${
        popular ? "border-primary/25" : "border-border/60"
      }`}
      style={cardStyle}
    >
      <div className="relative z-10 flex flex-1 flex-col">
        <div className="mb-2 flex items-start justify-between gap-2">
          <h3 className="font-screenplay m-0 text-lg font-medium tracking-tight text-foreground">
            {plan.name}
          </h3>
          {plan.betaBadge ? (
            <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {plan.betaBadge}
            </span>
          ) : null}
        </div>

        <p className="m-0 mb-4 line-clamp-2 text-sm leading-relaxed text-muted-foreground/70">
          {plan.description}
        </p>

        <div className="mb-5">
          <div className="flex items-end gap-1.5">
            <span className="font-screenplay text-4xl leading-none text-foreground">
              {formatPlanPrice(plan.priceMonth)}
            </span>
            <span className="font-screenplay pb-1 text-base text-muted-foreground">
              {plan.priceLabel}
            </span>
          </div>
        </div>

        {plan.upsellLeadIn ? (
          <p className="m-0 mb-2.5 text-[13px] leading-relaxed text-muted-foreground">
            {plan.upsellLeadIn}
          </p>
        ) : null}

        <ul className="m-0 flex flex-1 list-none flex-col gap-2.5 p-0">
          {plan.features.map((f) => (
            <li
              key={f}
              className="flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground/70"
            >
              <Check
                className="mt-0.5 shrink-0 text-chart-4"
                size={14}
                strokeWidth={2.5}
              />
              {f}
            </li>
          ))}
        </ul>

        <Button
          variant={planButtonVariant(plan.id)}
          size="large"
          className="mt-5 w-full"
          onClick={() => onSelect(plan.id)}
        >
          {plan.buttonText}
        </Button>
      </div>
    </motion.div>
  );
}
