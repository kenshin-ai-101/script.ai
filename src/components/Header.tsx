"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { AuthButtons } from "@/components/AuthButtons";

const NAV_ITEM_CLASS =
  "whitespace-nowrap px-4 py-1.5 text-base font-normal text-foreground transition-colors hover:text-primary";

export function Header({ showAuthButtons = true }: { showAuthButtons?: boolean }) {
  const { dict, locale } = useDictionary();
  const router = useRouter();

  const links = [
    { href: "features", label: dict.nav.features },
    { href: "blog", label: dict.nav.blog },
    { href: "docs", label: dict.nav.docs },
    { href: "pricing", label: dict.nav.pricing },
  ] as const;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-border/20 bg-background">
      <div className="mx-auto flex h-full w-full max-w-7xl flex-row items-center px-4 md:px-12">
        <div className="flex shrink-0 items-center">
          <Link
            href={localePath(locale)}
            className="inline-flex items-center gap-2 transition-opacity hover:opacity-80"
            aria-label="返回首页"
          >
            <Logo
              size={28}
              className="h-6 w-auto shrink-0 md:h-6"
              priority
              showWordmark
              wordmarkClassName="text-base"
            />
          </Link>
        </div>

        <nav className="hidden flex-1 flex-row flex-nowrap items-center justify-center md:flex">
          {links.map((item) => (
            <button
              key={item.href}
              type="button"
              className={NAV_ITEM_CLASS}
              onClick={() => router.push(localePath(locale, item.href))}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className={`flex items-center gap-1 ${NAV_ITEM_CLASS}`}
          >
            {dict.nav.more}
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </button>
        </nav>

        <div className="ml-auto hidden flex-none items-center justify-end gap-2 md:flex">
          <LocaleSwitcher />
          {showAuthButtons ? <AuthButtons /> : null}
        </div>
      </div>
    </header>
  );
}
