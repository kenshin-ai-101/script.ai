"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { getLatestHighlights } from "@/lib/highlights";
import { useDictionary } from "@/i18n/dictionary-context";
import { MarketingContainer } from "@/components/layout/MarketingContainer";
import { localePath } from "@/lib/paths";

export function RecentHighlights() {
  const { dict, locale } = useDictionary();
  const entries = getLatestHighlights(3);

  return (
    <section className="bg-muted py-10 md:py-20">
      <MarketingContainer>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-4 text-xl font-normal leading-normal tracking-[0.5%] text-foreground md:mb-6 md:text-2xl"
        >
          {dict.recentHighlights.title}
        </motion.h2>

        <div className="flex flex-col gap-3">
          {entries.map((entry, i) => (
            <Link
              key={entry.slug}
              href={localePath(locale, `recent-highlights/${entry.slug}`)}
              className="block"
            >
              <motion.article
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 * i }}
                className="group cursor-pointer rounded border border-border/10 bg-accent p-3 transition-colors hover:bg-background md:p-4"
              >
                <div className="flex flex-col gap-3 md:gap-4">
                  <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-normal leading-normal tracking-[0.5%] text-foreground transition-colors group-hover:text-primary md:text-base">
                      {entry.title}
                    </h3>
                    <p className="text-xs font-normal leading-normal tracking-[0.5%] text-muted-foreground md:text-base">
                      {entry.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-2">
                    <span className="text-xs font-normal uppercase leading-normal text-muted-foreground md:text-base">
                      {entry.category} ·
                    </span>
                    <span className="text-xs font-normal leading-normal tracking-[0.52%] text-muted-foreground md:text-base">
                      {entry.date}
                    </span>
                  </div>
                </div>
              </motion.article>
            </Link>
          ))}

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="mt-2"
          >
            <Link
              href={localePath(locale, "recent-highlights")}
              className="text-sm font-normal leading-normal tracking-[0.5%] text-primary transition-colors hover:text-chart-4 md:text-base"
            >
              {dict.recentHighlights.viewMore}
            </Link>
          </motion.div>
        </div>
      </MarketingContainer>
    </section>
  );
}
