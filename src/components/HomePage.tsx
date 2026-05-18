"use client";

import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { StayAhead } from "@/components/StayAhead";
import { CoreModules } from "@/components/CoreModules";
import { PricingSection } from "@/components/PricingSection";
import { CreatorsTestimonials } from "@/components/CreatorsTestimonials";
import { WhatsNew } from "@/components/WhatsNew";
import { JoinUsSection } from "@/components/JoinUsSection";
import { RecentHighlights } from "@/components/RecentHighlights";
import { TryLaperCta } from "@/components/TryLaperCta";
import { Footer } from "@/components/Footer";
import { PageWaves } from "@/components/waves/PageWaves";
import { MarketingContainer } from "@/components/layout/MarketingContainer";

export function HomePage() {
  return (
    <>
      <PageWaves />
      <div className="relative z-10">
        <Header />
        <div className="pt-36" data-fast-scroll="scroll_to_hero">
          <MarketingContainer>
            <Hero />
          </MarketingContainer>
        </div>
        <main className="w-full space-y-20">
          <StayAhead />
          <CoreModules />
          <PricingSection />
          <CreatorsTestimonials />
          <WhatsNew />
          <JoinUsSection />
          <RecentHighlights />
          <TryLaperCta />
        </main>
        <Footer />
      </div>
    </>
  );
}
