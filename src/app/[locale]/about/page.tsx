"use client";

import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

export default function AboutPage() {
  const { dict, locale } = useDictionary();

  return (
    <MarketingShell>
      <section className="mx-auto max-w-3xl px-6 py-20 lg:px-8">
        <h1 className="text-4xl font-semibold">{dict.footer.about}</h1>
        <p className="mt-6 leading-relaxed text-muted-foreground">
          Script is a pre-production platform for screenwriters and writers&apos;
          rooms — collaborative screenplay editing, AI advisors, and production
          tooling in one place.
        </p>
        <p className="mt-8 text-sm">
          <Link href={localePath(locale)} className="underline">
            {dict.common.backHome}
          </Link>
        </p>
      </section>
    </MarketingShell>
  );
}
