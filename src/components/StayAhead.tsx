"use client";

import { motion } from "framer-motion";
import { useDictionary } from "@/i18n/dictionary-context";
import { MarketingContainer } from "@/components/layout/MarketingContainer";
import { SectionHeading } from "@/components/layout/SectionHeading";

const CONTENT_TYPES = ["filmLong", "filmShort", "vlog", "animatedVideo"] as const;
const ADVISORS = ["hollywood", "classical", "hero", "nolan"] as const;

function ContentTypePreview() {
  const { dict } = useDictionary();
  const labels = dict.stayAhead.formats.items;

  return (
    <div className="absolute top-1/2 left-1/2 w-80 -translate-x-1/2 -translate-y-1/2">
      <div className="rounded-lg bg-background p-1 ring-1 ring-border/10">
        <div className="space-y-1">
          {CONTENT_TYPES.map((id, i) => (
            <div
              key={id}
              className={`flex cursor-pointer items-center justify-between rounded px-3 py-3 transition-colors ${
                i === 0 ? "bg-accent/50" : "hover:bg-accent/30"
              }`}
            >
              <span className="text-sm text-foreground">{labels[id]}</span>
              {i === 0 ? <span className="text-sm text-chart-4">✓</span> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const TAG_CLASS: Record<string, string> = {
  important: "bg-destructive/15 text-destructive",
  suggestion: "bg-amber-500/15 text-amber-700",
};

function CollabPreview() {
  const { dict } = useDictionary();
  const comments = dict.stayAhead.collab.preview.comments;

  return (
    <div className="absolute top-1/2 left-1/2 w-80 -translate-x-1/2 -translate-y-1/2 space-y-3">
      {comments.map((c, r) => (
        <motion.div
          key={c.user}
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 * r }}
          className="overflow-hidden rounded-3xl border border-border/60 bg-background backdrop-blur-xl"
          style={{ boxShadow: "var(--shadow-md)" }}
        >
          <div className="p-1">
            <div className="flex flex-wrap items-center gap-1 p-2">
              <div className="flex items-center gap-1.5 rounded-full border border-border/80 bg-gradient-to-b from-white/8 via-white/6 to-white/5 px-2 py-1 pl-1 backdrop-blur-xl">
                <span
                  className={`h-4 w-4 shrink-0 rounded-full ${
                    r === 0
                      ? "bg-gradient-to-br from-purple-400 to-pink-400"
                      : "bg-gradient-to-br from-blue-400 to-cyan-400"
                  }`}
                />
                <span className="text-xs leading-none text-muted-foreground">{c.user}</span>
              </div>
              <span className="text-xs text-muted-foreground">{c.time}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${TAG_CLASS[c.variant]}`}>{c.tag}</span>
            </div>
            <p className="px-4 pb-2 text-sm leading-relaxed text-foreground">{c.content}</p>
            <div className="px-4 pb-2">
              <button
                type="button"
                className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Reply
              </button>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function AdvisorPreview() {
  const { dict } = useDictionary();
  const labels = dict.stayAhead.advisors.preview;

  return (
    <div className="absolute top-1/2 left-1/2 w-80 -translate-x-1/2 -translate-y-1/2">
      <div className="w-full rounded-lg bg-background p-1 ring-1 ring-border/10">
        <div className="space-y-1">
          {ADVISORS.map((id, i) => (
            <div
              key={id}
              className={`flex cursor-pointer items-center justify-between rounded px-3 py-3 transition-colors ${
                i === 0 ? "bg-accent/50" : "hover:bg-accent/30"
              }`}
            >
              <span className="text-sm text-foreground">{labels[id]}</span>
              {i === 0 ? <span className="text-sm text-chart-4">✓</span> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type CardConfig = {
  title: string;
  description: string;
  link: string;
  preview: "formats" | "collab" | "advisors";
};

export function StayAhead() {
  const { dict } = useDictionary();

  const cards: CardConfig[] = [
    {
      title: dict.stayAhead.formats.title,
      description: dict.stayAhead.formats.description,
      link: dict.stayAhead.formats.explore + " ↗",
      preview: "formats",
    },
    {
      title: dict.stayAhead.collab.title,
      description: dict.stayAhead.collab.description,
      link: dict.stayAhead.formats.explore + " ↗",
      preview: "collab",
    },
    {
      title: dict.stayAhead.advisors.title,
      description: dict.stayAhead.advisors.description,
      link: dict.stayAhead.advisors.cta + " ↗",
      preview: "advisors",
    },
  ];

  return (
    <section id="features">
      <MarketingContainer>
        <SectionHeading title={dict.stayAhead.title} />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {cards.map((card, index) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 * index }}
              className="group cursor-pointer overflow-hidden rounded border border-border/10 bg-muted"
            >
              <div className="flex h-auto flex-col md:h-[34.5rem]">
                <div className="flex flex-1 flex-col justify-between p-4 md:p-5 md:pb-0">
                  <div className="">
                    <h3 className="mb-2 text-sm font-normal leading-normal tracking-[0.5%] text-foreground md:text-base">
                      {card.title}
                    </h3>
                    <p className="text-sm font-normal leading-normal tracking-[0.5%] text-muted-foreground md:text-base">
                      {card.description}
                    </p>
                  </div>
                  <div className="mt-3 md:mt-4">
                    <button
                      type="button"
                      className="text-sm font-normal leading-normal tracking-[0.52%] text-primary transition-colors hover:text-chart-4 md:text-base"
                    >
                      {card.link}
                    </button>
                  </div>
                </div>
                <div className="relative mt-5 hidden h-96 overflow-hidden border-t border-border bg-gradient-to-b from-border/5 to-muted md:block">
                  {card.preview === "formats" && <ContentTypePreview />}
                  {card.preview === "collab" && <CollabPreview />}
                  {card.preview === "advisors" && <AdvisorPreview />}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </MarketingContainer>
    </section>
  );
}
