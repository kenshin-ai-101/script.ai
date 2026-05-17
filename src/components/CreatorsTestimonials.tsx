"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { useDictionary } from "@/i18n/dictionary-context";
import { TESTIMONIALS } from "@/lib/testimonials";
import { MarketingContainer } from "@/components/layout/MarketingContainer";

export function CreatorsTestimonials() {
  const { dict } = useDictionary();

  return (
    <section>
      <MarketingContainer>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-8 text-left text-xl font-normal leading-tight tracking-[-2%] text-foreground md:mb-14 md:text-2xl"
        >
          {dict.creators.title}
        </motion.h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {TESTIMONIALS.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 * i }}
              className="flex overflow-hidden rounded-lg border border-border/10 bg-muted"
            >
              <figure className="flex w-full flex-col p-4 md:p-5">
                <blockquote className="mb-6 flex-1 md:mb-11">
                  <p className="text-sm font-normal leading-normal tracking-[0.5%] text-foreground md:text-base">
                    {item.quote}
                  </p>
                </blockquote>
                <figcaption className="flex items-center gap-3">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-border bg-accent">
                    <Image
                      src={item.avatar}
                      alt={item.author}
                      width={40}
                      height={40}
                      className="h-full w-full object-cover"
                      unoptimized
                    />
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span className="block text-xs font-normal leading-normal tracking-[1%] text-foreground md:text-sm">
                      {item.author}
                    </span>
                    <span className="block text-xs font-normal leading-normal tracking-[1%] text-muted-foreground md:text-sm">
                      {item.handle}
                    </span>
                    <span className="mt-0.5 block text-xs font-normal leading-normal text-muted-foreground">
                      {item.location}
                    </span>
                  </div>
                </figcaption>
              </figure>
            </motion.div>
          ))}
        </div>
      </MarketingContainer>
    </section>
  );
}
