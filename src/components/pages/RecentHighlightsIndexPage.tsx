"use client";

import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { HIGHLIGHT_ENTRIES } from "@/lib/highlights";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

export function RecentHighlightsIndexPage() {
  const { dict, locale } = useDictionary();

  return (
    <MarketingShell>
      <section className="mx-auto max-w-3xl px-6 py-20 lg:px-8">
        <h1 className="text-4xl font-semibold tracking-tight">
          {dict.recentHighlights.title}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {dict.recentHighlights.indexSubtitle}
        </p>

        <ul className="mt-12 space-y-4">
          {HIGHLIGHT_ENTRIES.map((entry) => (
            <li key={entry.slug}>
              <Link
                href={localePath(locale, `recent-highlights/${entry.slug}`)}
                className="group block rounded border border-border/10 bg-muted p-4 transition-colors hover:bg-accent"
              >
                <p className="text-xs uppercase text-muted-foreground">
                  {entry.category} · {entry.date}
                </p>
                <h2 className="mt-2 text-lg font-medium transition-colors group-hover:text-primary">
                  {entry.title}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {entry.description}
                </p>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-12 text-sm text-muted-foreground">
          <Link href={localePath(locale)} className="underline">
            {dict.common.backHome}
          </Link>
        </p>
      </section>
    </MarketingShell>
  );
}
