"use client";

import { motion } from "framer-motion";
import { useDictionary } from "@/i18n/dictionary-context";
import { PLANS, type PlanId } from "@/lib/plans";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";
import { PlanCard } from "@/components/pricing/PlanCard";
import { MarketingContainer } from "@/components/layout/MarketingContainer";

export function PricingSection() {
  const { dict } = useDictionary();
  const startGoogleSignIn = useGoogleSignIn();

  const handleSelect = (_id: PlanId) => {
    startGoogleSignIn();
  };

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
    <section id="pricing">
      <MarketingContainer>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-8 text-left md:mb-14"
        >
          <h2 className="mb-2 text-xl font-normal leading-tight tracking-[-2%] text-foreground md:mb-3 md:text-2xl">
            {dict.pricingShowcase.title}
          </h2>
          <p className="text-sm text-muted-foreground md:text-base">
            {dict.pricingShowcase.subtitle}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3 md:gap-6">
          {plans.map((plan, index) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              index={index}
              onSelect={handleSelect}
            />
          ))}
        </div>
      </MarketingContainer>
    </section>
  );
}
