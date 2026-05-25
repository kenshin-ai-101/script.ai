"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";

import { PlanCard, type PlanCardPlan } from "@/components/pricing/PlanCard";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";
import { isLaperApiEnabled, listSubscriptionPlans } from "@/lib/laper-api";
import { PLANS } from "@/lib/plans";
import type { ModalPayload } from "@/lib/modals/dl";

type SubscriptionModalProps = {
  reason?: ModalPayload["subscription"]["reason"];
  onClose: () => void;
};

export function SubscriptionModal({ reason, onClose }: SubscriptionModalProps) {
  const { dict, locale } = useDictionary();
  const close = dict.app.modals.close;
  const gate =
    reason === "invite_limit"
      ? dict.app.modals.subscription.gate.inviteLimit
      : reason === "upgrade"
        ? dict.app.modals.subscription.gate.upgrade
        : dict.app.modals.subscription.gate.projectLimit;
  const [loading, setLoading] = useState(() => isLaperApiEnabled());

  const plans: PlanCardPlan[] = PLANS.map((config) => {
    const tier = dict.plans[config.id];
    return {
      id: config.id,
      name: tier.name,
      description: tier.description,
      priceMonth: config.priceMonth,
      priceLabel: dict.plans.priceLabelMonth,
      popular: config.popular,
      betaBadge: config.popular ? dict.plans.badgePopular : undefined,
      upsellLeadIn:
        config.id === "senior"
          ? dict.plans.upsellSenior
          : config.id === "master"
            ? dict.plans.upsellMaster
            : undefined,
      features: tier.features,
      buttonText: tier.buttonText,
    };
  });

  useEffect(() => {
    if (!isLaperApiEnabled()) return;
    void listSubscriptionPlans()
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onSelect = useCallback(
    () => {
      window.location.href = localePath(locale, "pricing");
    },
    [locale],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={close}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal
        aria-labelledby="subscription-gate-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div>
            <h2
              id="subscription-gate-title"
              className="text-xl font-semibold tracking-tight"
            >
              {gate.title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{gate.description}</p>
          </div>
          <button
            type="button"
            className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-accent"
            aria-label={close}
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-6">
          {loading ? (
            <p className="text-center text-sm text-muted-foreground">
              {dict.app.list.loading}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
              {plans.map((plan, index) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  index={index}
                  onSelect={onSelect}
                />
              ))}
            </div>
          )}
          <p className="mt-6 text-center text-sm text-muted-foreground">
            <Link
              href={localePath(locale, "pricing")}
              className="underline"
              onClick={onClose}
            >
              {dict.app.modals.subscription.viewPricing}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
