"use client";

import { motion } from "framer-motion";
import { AdvisorTeamDemo } from "@/components/AdvisorTeamDemo";
import { WritingAssistantDemo } from "@/components/WritingAssistantDemo";
import { CharacterRelationsDemo } from "@/components/CharacterRelationsDemo";
import { StoryboardDemo } from "@/components/StoryboardDemo";
import { useDictionary } from "@/i18n/dictionary-context";
import { MarketingContainer } from "@/components/layout/MarketingContainer";

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.55 },
};

function AdvisorTeamSection() {
  const { dict } = useDictionary();

  return (
    <motion.section
      {...fadeUp}
      className="flex flex-col items-center gap-10 md:flex-row md:gap-8"
    >
      <div className="w-full md:w-[30%]">
        <h3 className="text-xl font-normal leading-snug tracking-[-1.25%] text-foreground md:text-2xl">
          {dict.modules.advisorTeam.title}
        </h3>
        <p className="mt-3 text-sm font-normal leading-normal tracking-[0.5%] text-muted-foreground md:text-base">
          {dict.modules.advisorTeam.description}
        </p>
        <button
          type="button"
          className="mt-6 font-mono text-sm font-semibold tracking-tight text-[var(--tech-green-dark)] transition-colors hover:text-tech-green md:text-base"
        >
          {dict.modules.advisorTeam.link} →
        </button>
      </div>
      <div className="w-full md:w-[70%]">
        <AdvisorTeamDemo />
      </div>
    </motion.section>
  );
}

function WritingAssistantSection() {
  const { dict } = useDictionary();

  return (
    <motion.section
      {...fadeUp}
      className="flex flex-col items-center gap-10 md:flex-row-reverse md:gap-8"
    >
      <div className="w-full md:w-[30%]">
        <h3 className="text-xl font-normal leading-snug tracking-[-1.25%] text-foreground md:text-2xl">
          {dict.modules.writing.title}
        </h3>
        <p className="mt-3 text-sm font-normal leading-normal tracking-[0.5%] text-muted-foreground md:text-base">
          {dict.modules.writing.description}
        </p>
        <button
          type="button"
          className="mt-6 font-mono text-sm font-semibold tracking-tight text-[var(--tech-green-dark)] transition-colors hover:text-tech-green md:text-base"
        >
          {dict.modules.writing.link} →
        </button>
      </div>
      <div className="w-full md:w-[70%]">
        <WritingAssistantDemo />
      </div>
    </motion.section>
  );
}

function RelationsSection() {
  const { dict } = useDictionary();

  return (
    <motion.section
      {...fadeUp}
      className="flex flex-col items-center gap-10 md:flex-row md:gap-8"
    >
      <div className="w-full md:w-[30%]">
        <h3 className="text-xl font-normal leading-snug tracking-[-1.25%] text-foreground md:text-2xl">
          {dict.modules.relations.title}
        </h3>
        <p className="mt-3 text-sm font-normal leading-normal tracking-[0.5%] text-muted-foreground md:text-base">
          {dict.modules.relations.description}
        </p>
        <button
          type="button"
          className="mt-6 font-mono text-sm font-semibold tracking-tight text-[var(--tech-green-dark)] transition-colors hover:text-tech-green md:text-base"
        >
          {dict.modules.relations.link} →
        </button>
      </div>
      <div className="w-full md:w-[70%]">
        <CharacterRelationsDemo />
      </div>
    </motion.section>
  );
}

function StoryboardSection() {
  const { dict } = useDictionary();

  return (
    <motion.section
      {...fadeUp}
      className="flex flex-col items-center gap-10 md:flex-row-reverse md:gap-8"
    >
      <div className="w-full md:w-[30%]">
        <h3 className="text-xl font-normal leading-snug tracking-[-0.5%] text-foreground md:text-2xl">
          {dict.modules.storyboard.title}
        </h3>
        <p className="mt-3 text-sm font-normal leading-normal text-muted-foreground md:text-base">
          {dict.modules.storyboard.description}
        </p>
        <button
          type="button"
          className="mt-6 text-sm font-normal leading-normal text-primary transition-colors hover:text-chart-4 md:text-base"
        >
          {dict.modules.storyboard.link} →
        </button>
      </div>
      <div className="w-full md:w-[70%]">
        <StoryboardDemo />
      </div>
    </motion.section>
  );
}

export function CoreModules() {
  return (
    <section>
      <MarketingContainer className="space-y-20 md:space-y-24">
        <AdvisorTeamSection />

        <WritingAssistantSection />

        <RelationsSection />

        <StoryboardSection />
      </MarketingContainer>
    </section>
  );
}
