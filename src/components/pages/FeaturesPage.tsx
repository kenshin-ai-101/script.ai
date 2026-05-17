"use client";

import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { CoreModules } from "@/components/CoreModules";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

export function FeaturesPage() {
  const { dict, locale } = useDictionary();

  return (
    <MarketingShell>
      <section className="mx-auto max-w-4xl px-6 py-20 text-center lg:px-8">
        <h1 className="text-4xl font-semibold tracking-tight">
          {dict.features.title}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {dict.features.subtitle}
        </p>
      </section>
      <CoreModules />
      <p className="pb-16 text-center text-sm text-muted-foreground">
        <Link href={localePath(locale)} className="underline">
          {dict.common.backHome}
        </Link>
      </p>
    </MarketingShell>
  );
}
