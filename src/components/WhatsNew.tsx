"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { getLatestChangelog } from "@/lib/changelog";
import { useDictionary } from "@/i18n/dictionary-context";
import { MarketingContainer } from "@/components/layout/MarketingContainer";
import { localePath } from "@/lib/paths";

export function WhatsNew() {
  const { dict, locale } = useDictionary();
  const entries = getLatestChangelog(4);

  return (
    <section id="whats-new">
      <MarketingContainer>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-4 text-xl font-normal leading-snug tracking-[-1.25%] text-foreground md:mb-6 md:text-2xl"
        >
          {dict.changelog.title}
        </motion.h2>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-1 gap-3 md:grid-cols-4"
        >
          {entries.map((entry, i) => (
            <Link
              key={entry.slug}
              href={localePath(locale, `changelog/${entry.slug}`)}
              className="block"
            >
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 * i }}
                className="group relative h-auto cursor-pointer overflow-hidden rounded border border-border/10 bg-muted transition-colors hover:bg-accent md:h-32"
              >
                <div className="flex h-full flex-col justify-between gap-3 p-4 md:gap-0 md:p-5">
                  <div className="flex items-center gap-2 md:gap-3">
                    <span className="inline-flex items-center justify-center rounded-full border border-muted-foreground px-2 py-1 text-xs font-normal leading-none tracking-[1%] text-muted-foreground md:px-2.5 md:text-sm">
                      v{entry.version}
                    </span>
                    <span className="text-xs font-normal leading-normal tracking-[0.52%] text-muted-foreground md:text-base">
                      {entry.date}
                    </span>
                  </div>
                  <p className="text-sm font-normal leading-normal tracking-[0.5%] text-foreground md:text-base">
                    {entry.title}
                  </p>
                </div>
                <div className="pointer-events-none absolute inset-0 rounded border border-transparent transition-colors group-hover:border-primary/20" />
              </motion.div>
            </Link>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="mt-6 text-center md:mt-8"
        >
          <Link
            href={localePath(locale, "changelog")}
            className="text-sm font-normal leading-normal tracking-[0.51%] text-primary transition-colors hover:text-chart-4 md:text-base"
          >
            {dict.changelog.viewMore}
          </Link>
        </motion.div>
      </MarketingContainer>
    </section>
  );
}
