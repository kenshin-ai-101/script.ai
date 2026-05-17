"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { AuthButtons } from "@/components/AuthButtons";

export function Header() {
  const { dict, locale } = useDictionary();

  const links = [
    { href: "features", label: dict.nav.features },
    { href: "blog", label: dict.nav.blog },
    { href: "docs", label: dict.nav.docs },
    { href: "pricing", label: dict.nav.pricing },
  ] as const;

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-12">
        <Link
          href={localePath(locale)}
          className="flex items-center gap-2.5"
        >
          <Logo size={28} className="h-7 w-7 shrink-0" priority />
          <span className="text-lg font-semibold tracking-tight">Laper</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((item) => (
            <Link
              key={item.href}
              href={localePath(locale, item.href)}
              className="text-sm text-foreground/80 transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            className="flex items-center gap-1 text-sm text-foreground/80 transition-colors hover:text-foreground"
          >
            {dict.nav.more}
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </button>
        </nav>

        <div className="flex items-center gap-3">
          <LocaleSwitcher />
          <AuthButtons />
        </div>
      </div>
    </header>
  );
}
