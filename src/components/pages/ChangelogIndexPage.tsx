"use client";

import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { CHANGELOG_ENTRIES } from "@/lib/changelog";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

export function ChangelogIndexPage() {
  const { dict, locale } = useDictionary();

  return (
    <MarketingShell>
      <section className="mx-auto max-w-3xl px-6 py-20 lg:px-8">
        <h1 className="text-4xl font-semibold tracking-tight">
          {dict.changelog.title}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {dict.changelog.indexSubtitle}
        </p>

        <ul className="mt-12 divide-y divide-border">
          {CHANGELOG_ENTRIES.map((entry) => (
            <li key={entry.slug} className="py-6">
              <Link
                href={localePath(locale, `changelog/${entry.slug}`)}
                className="group block"
              >
                <p className="text-xs text-muted-foreground">
                  v{entry.version} · {entry.date}
                </p>
                <h2 className="mt-1 text-lg font-medium transition-colors group-hover:text-primary">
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
