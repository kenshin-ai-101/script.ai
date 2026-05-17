"use client";

import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

export function LegalPage({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  const { dict, locale } = useDictionary();

  return (
    <MarketingShell>
      <article className="mx-auto max-w-3xl px-6 py-20 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-8 leading-relaxed text-muted-foreground">{body}</p>
        <p className="mt-12 text-sm">
          <Link href={localePath(locale)} className="underline">
            {dict.common.backHome}
          </Link>
        </p>
      </article>
    </MarketingShell>
  );
}
