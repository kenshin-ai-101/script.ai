"use client";

import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

const PLACEHOLDER_POSTS = [
  { title: "Introducing Script AI Script Advisor Team", date: "2025-03-12" },
  { title: "Real-time collaboration with Loro CRDT", date: "2025-02-28" },
  { title: "From screenplay to storyboard in one flow", date: "2025-01-15" },
];

export function BlogPage() {
  const { dict, locale } = useDictionary();

  return (
    <MarketingShell>
      <section className="mx-auto max-w-3xl px-6 py-20 lg:px-8">
        <h1 className="text-4xl font-semibold tracking-tight">
          {dict.blog.title}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {dict.blog.subtitle}
        </p>

        <ul className="mt-12 divide-y divide-border">
          {PLACEHOLDER_POSTS.map((post) => (
            <li key={post.title} className="py-6">
              <p className="text-xs text-muted-foreground">{post.date}</p>
              <h2 className="mt-1 text-lg font-medium">{post.title}</h2>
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
