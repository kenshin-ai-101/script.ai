"use client";

import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { MeetingShowcaseUI } from "@/components/MeetingShowcaseUI";
import { Button } from "@/components/ui/Button";
import { MarketingContainer } from "@/components/layout/MarketingContainer";
import { useDictionary } from "@/i18n/dictionary-context";

const JOIN_URL = "https://x.com/liangshizhi";

export function JoinUsSection() {
  const { dict } = useDictionary();

  return (
    <section>
      <MarketingContainer>
        <div className="flex flex-col gap-8 md:gap-14">
          <div className="flex max-w-3xl flex-col gap-4 md:gap-6">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-xl font-normal leading-tight tracking-[-2%] text-foreground md:text-2xl"
            >
              {dict.joinUs.title}
            </motion.h2>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <Button
                variant="secondary"
                size="large"
                className="w-full !rounded-full md:w-auto"
                onClick={() => window.open(JOIN_URL, "_blank", "noopener,noreferrer")}
              >
                <span className="flex items-center gap-2">
                  {dict.joinUs.btnText}
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Button>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="h-[32rem] w-full overflow-hidden rounded-2xl border border-border/10 bg-background shadow-[0_24px_80px_-32px_rgba(26,74,53,0.18)] md:h-[45.7rem]"
          >
            <MeetingShowcaseUI labels={dict.joinUs.showcase} />
          </motion.div>
        </div>
      </MarketingContainer>
    </section>
  );
}
