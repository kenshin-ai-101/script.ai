"use client";

import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

export function DocsPage() {
  const { dict, locale } = useDictionary();
  const sections = Object.values(dict.docs.sections);

  return (
    <MarketingShell>
      <section className="mx-auto max-w-3xl px-6 py-20 lg:px-8">
        <h1 className="text-4xl font-semibold tracking-tight">
          {dict.docs.title}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {dict.docs.subtitle}
        </p>

        <nav className="mt-12 space-y-3">
          {sections.map((title) => (
            <div
              key={title}
              className="flex items-center justify-between rounded-xl border border-border px-5 py-4 transition-colors hover:bg-muted/50"
            >
              <span className="font-medium">{title}</span>
              <span className="text-sm text-muted-foreground">→</span>
            </div>
          ))}
        </nav>

        <p className="mt-12 text-sm text-muted-foreground">
          <Link href={localePath(locale)} className="underline">
            {dict.common.backHome}
          </Link>
        </p>
      </section>
    </MarketingShell>
  );
}
