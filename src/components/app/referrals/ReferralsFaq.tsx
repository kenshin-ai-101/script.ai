"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";

const FAQ_KEYS = [
  "whatIs",
  "howMuch",
  "howStart",
  "whenPaid",
  "multipleLinks",
  "limit",
  "track",
] as const;

export function ReferralsFaq() {
  const { dict } = useDictionary();
  const r = dict.referrals;
  const [openKey, setOpenKey] = useState<string | null>(null);

  return (
    <div className="flex flex-col">
      {FAQ_KEYS.map((key) => {
        const open = openKey === key;
        return (
          <div key={key} className="border-b border-border last:border-b-0">
            <button
              type="button"
              onClick={() => setOpenKey(open ? null : key)}
              className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50"
            >
              <span className="text-sm font-medium leading-5 text-foreground">
                {r.faq[key].q}
              </span>
              <ChevronRight
                className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:text-foreground ${open ? "rotate-90" : ""}`}
              />
            </button>
            {open ? (
              <div className="border-t border-border/60 bg-muted/20 px-4 py-3">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {r.faq[key].a}
                </p>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
