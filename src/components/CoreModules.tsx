"use client";

import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { AdvisorTeamDemo } from "@/components/AdvisorTeamDemo";
import { useDictionary } from "@/i18n/dictionary-context";
import { MarketingContainer } from "@/components/layout/MarketingContainer";

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.55 },
};

function ModuleSection({
  title,
  description,
  label,
  children,
  reverse = false,
}: {
  title: string;
  description: string;
  label: string;
  children: React.ReactNode;
  reverse?: boolean;
}) {
  return (
    <motion.section
      {...fadeUp}
      className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${
        reverse ? "lg:[&>*:first-child]:order-2" : ""
      }`}
    >
      <div>
        <div className="mb-3 flex items-center gap-2 text-sm text-primary">
          <Sparkles className="h-4 w-4" />
          {label}
        </div>
        <h3 className="text-xl font-normal leading-snug tracking-[-1.25%] text-foreground md:text-2xl">
          {title}
        </h3>
        <p className="mt-3 text-sm font-normal leading-normal tracking-[0.5%] text-muted-foreground md:text-base">
          {description}
        </p>
        <button
          type="button"
          className="mt-5 inline-flex items-center gap-1 text-sm font-normal tracking-[0.52%] text-primary transition-colors hover:text-chart-4 md:text-base"
        >
          Learn more <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
        {children}
      </div>
    </motion.section>
  );
}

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

function ScreenplayDemo() {
  return (
    <div className="p-5 font-screenplay text-sm leading-relaxed">
      <div className="mb-3 flex items-center gap-2 text-xs font-sans text-muted-foreground">
        <span className="rounded bg-primary/10 px-2 py-0.5 text-primary">A</span>
        <span className="rounded bg-muted px-2 py-0.5">B</span>
        <span>2 writers · CRDT synced</span>
      </div>
      <p className="font-semibold">INT. CRUISE SHIP DECK - NIGHT</p>
      <p className="mt-2 text-muted-foreground">
        Moonlight spills across the empty deck. OSCAR sits in his wheelchair,
        staring at the sea.
      </p>
      <p className="mt-3">
        <span className="font-semibold">OSCAR</span>
        <br />
        Do you believe in fate, Nigel?
      </p>
      <p className="mt-2">
        <span className="font-semibold">NIGEL</span>
        <br />
        I believe in coincidence. Fate is just coincidence with better PR.
      </p>
      <p className="mt-3 font-sans text-xs text-muted-foreground">
        Page 1 · Scene 1
      </p>
    </div>
  );
}

function RelationsDemo() {
  const nodes = ["Oscar", "Mimi", "Nigel"];
  return (
    <div className="p-5">
      <p className="mb-4 text-xs text-muted-foreground">Relation Network · 3 Relations</p>
      <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
        <svg viewBox="0 0 160 160" className="absolute inset-0 h-full w-full">
          <line x1="80" y1="30" x2="30" y2="120" stroke="#1a4a35" strokeOpacity="0.3" />
          <line x1="80" y1="30" x2="130" y2="120" stroke="#1a4a35" strokeOpacity="0.3" />
          <line x1="30" y1="120" x2="130" y2="120" stroke="#1a4a35" strokeOpacity="0.3" />
        </svg>
        {nodes.map((name, i) => {
          const positions = [
            "top-0 left-1/2 -translate-x-1/2",
            "bottom-2 left-2",
            "bottom-2 right-2",
          ];
          return (
            <div
              key={name}
              className={`absolute ${positions[i]} rounded-lg border border-primary/30 bg-background px-3 py-2 text-center text-xs shadow-sm`}
            >
              <p className="font-medium">{name}</p>
              <p className="text-[10px] text-muted-foreground">8 scenes</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StoryboardDemo() {
  const shots = [
    "Cruise ship glides through moonlit waters",
    "Oscar in wheelchair on deck",
    "Oscar's intense gaze as he speaks",
    "Nigel listening, uncomfortable",
  ];
  return (
    <div className="p-4">
      <p className="mb-3 text-xs text-muted-foreground">
        Scene 01 - EXT. CRUISE SHIP DECK - NIGHT · 8 Shots
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {shots.map((desc, i) => (
          <div
            key={desc}
            className="aspect-video rounded-lg border border-border bg-gradient-to-br from-primary/20 via-muted to-primary/5 p-2"
          >
            <span className="text-[10px] font-medium text-primary">
              {String(i + 1).padStart(2, "0")}
            </span>
            <p className="mt-1 text-[9px] leading-tight text-muted-foreground">
              {desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CoreModules() {
  const { dict } = useDictionary();

  return (
    <section>
      <MarketingContainer className="space-y-20 md:space-y-24">
        <AdvisorTeamSection />

        <ModuleSection
          title={dict.modules.writing.title}
          description={dict.modules.writing.description}
          label={dict.modules.writing.label}
          reverse
        >
          <ScreenplayDemo />
        </ModuleSection>

        <ModuleSection
          title={dict.modules.relations.title}
          description={dict.modules.relations.description}
          label={dict.modules.relations.label}
        >
          <RelationsDemo />
        </ModuleSection>

        <ModuleSection
          title={dict.modules.storyboard.title}
          description={dict.modules.storyboard.description}
          label={dict.modules.storyboard.label}
          reverse
        >
          <StoryboardDemo />
        </ModuleSection>
      </MarketingContainer>
    </section>
  );
}
