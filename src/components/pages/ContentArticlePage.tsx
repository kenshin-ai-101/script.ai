"use client";

import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

type ContentArticlePageProps = {
  title: string;
  meta: string;
  description: string;
  body: string[];
  backHref: string;
  backLabel: string;
};

export function ContentArticlePage({
  title,
  meta,
  description,
  body,
  backHref,
  backLabel,
}: ContentArticlePageProps) {
  const { dict, locale } = useDictionary();

  return (
    <MarketingShell>
      <article className="mx-auto max-w-3xl px-6 py-20 lg:px-8">
        <p className="text-sm text-muted-foreground">{meta}</p>
        <h1 className="mt-3 text-3xl font-normal leading-snug tracking-tight text-foreground md:text-4xl">
          {title}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">{description}</p>

        <div className="mt-10 space-y-5 text-base font-normal leading-relaxed tracking-[0.5%] text-foreground">
          {body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <p className="mt-12 text-sm text-muted-foreground">
          <Link href={backHref} className="text-primary underline">
            {backLabel}
          </Link>
          {" · "}
          <Link href={localePath(locale)} className="underline">
            {dict.common.backHome}
          </Link>
        </p>
      </article>
    </MarketingShell>
  );
}
