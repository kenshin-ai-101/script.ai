"use client";

import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { PlanCard } from "@/components/pricing/PlanCard";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";
import { PLANS } from "@/lib/plans";

export function PricingPage() {
  const { dict, locale } = useDictionary();
  const startGoogleSignIn = useGoogleSignIn();

  const plans = PLANS.map((config) => {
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

  return (
    <MarketingShell>
      <section className="mx-auto max-w-6xl px-6 py-20 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-semibold tracking-tight">
            {dict.pricing.title}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            {dict.pricing.subtitle}
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 items-stretch gap-4 md:grid-cols-3 md:gap-6">
          {plans.map((plan, index) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              index={index}
              onSelect={() => startGoogleSignIn()}
            />
          ))}
        </div>

        <p className="mt-12 text-center text-sm text-muted-foreground">
          <Link href={localePath(locale)} className="underline">
            {dict.common.backHome}
          </Link>
        </p>
      </section>
    </MarketingShell>
  );
}
