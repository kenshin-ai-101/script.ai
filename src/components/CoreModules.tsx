"use client";

import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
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

function AdvisorDemo() {
  const characters = [
    {
      name: "Oscar",
      meta: "Male · 45 y/o · Writer",
      bio: "A once-passionate American writer now confined to a wheelchair.",
    },
    {
      name: "Mimi",
      meta: "Female · 32 y/o · Dancer",
      bio: "A French dancer whose beauty masks a complex psyche.",
    },
    {
      name: "Nigel",
      meta: "Male · 38 y/o · Businessman",
      bio: "A proper British businessman traveling with his wife.",
    },
  ];

  return (
    <div className="grid gap-0 md:grid-cols-[1fr_1.2fr]">
      <div className="border-b border-border p-4 md:border-b-0 md:border-r">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {["Drama", "Romance", "Thriller"].map((g) => (
            <span
              key={g}
              className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground"
            >
              {g}
            </span>
          ))}
        </div>
        <h4 className="font-semibold">Bitter Moon</h4>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          On a cruise to Istanbul, a British couple encounters an American writer
          in a wheelchair and his enigmatic French wife…
        </p>
        <div className="mt-4 space-y-2">
          {characters.map((c) => (
            <div
              key={c.name}
              className="rounded-lg border border-border bg-background p-2.5"
            >
              <p className="text-sm font-medium">{c.name}</p>
              <p className="text-[10px] text-muted-foreground">{c.meta}</p>
              <p className="mt-1 text-[10px] text-foreground/70">{c.bio}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="p-4">
        <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>Outline</span>
          <span>276 words · 55%</span>
        </div>
        <div className="space-y-2 text-xs">
          <p className="font-medium text-foreground">Act I - Encounter</p>
          <p className="text-muted-foreground">1. Opening — Nigel and Fiona on the cruise</p>
          <p className="text-muted-foreground">2. Meeting Oscar — The wheelchair-bound writer</p>
          <p className="font-medium text-foreground mt-2">Act II - Confession</p>
          <p className="text-muted-foreground">3. Paris Romance — Oscar recounts meeting Mimi</p>
          <p className="text-muted-foreground/60">… +13 more lines</p>
        </div>
        <div className="mt-4 space-y-2">
          {[
            { title: "Opening Image", time: "0′ - 3′", loc: "Cruise Ship · Night" },
            { title: "Catalyst", time: "12′ - 18′", loc: "Deck · Confession" },
          ].map((beat) => (
            <div
              key={beat.title}
              className="rounded-lg border border-border bg-muted/50 p-2.5"
            >
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>Beat · {beat.time}</span>
              </div>
              <p className="mt-1 text-sm font-medium">{beat.title}</p>
              <p className="text-[10px] text-muted-foreground">{beat.loc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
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
        <ModuleSection
          title={dict.modules.advisorTeam.title}
          description={dict.modules.advisorTeam.description}
          label={dict.modules.advisorTeam.label}
        >
          <AdvisorDemo />
        </ModuleSection>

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
