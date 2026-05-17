"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";

export function Footer() {
  const { dict, locale } = useDictionary();

  const columns: { heading: string; links: { label: string; href: string }[] }[] =
    [
      {
        heading: dict.footer.product,
        links: [
          { label: dict.nav.features, href: localePath(locale, "features") },
          { label: dict.nav.pricing, href: localePath(locale, "pricing") },
        ],
      },
      {
        heading: dict.footer.resources,
        links: [
          { label: dict.footer.changelog, href: localePath(locale, "blog") },
          { label: dict.whatsNew.title, href: localePath(locale) + "#whats-new" },
        ],
      },
      {
        heading: dict.footer.company,
        links: [
          { label: dict.footer.about, href: localePath(locale, "about") },
        ],
      },
      {
        heading: dict.footer.legal,
        links: [
          {
            label: dict.hero.terms,
            href: localePath(locale, "legal/terms"),
          },
          {
            label: dict.hero.privacy,
            href: localePath(locale, "legal/privacy"),
          },
          {
            label: dict.footer.credits,
            href: localePath(locale, "legal/credits"),
          },
        ],
      },
    ];

  return (
    <footer className="border-t border-border bg-background py-16">
      <div className="mx-auto max-w-7xl px-4 md:px-12">
        <div className="mb-12 flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <Link
              href={localePath(locale)}
              className="flex items-center gap-2"
            >
              <Logo size={24} className="shrink-0" />
              <span className="font-semibold">Laper</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              {dict.footer.builtWith}{" "}
              <a
                href="https://claude.com/product/claude-code"
                className="underline"
                target="_blank"
                rel="noreferrer"
              >
                Claude Code
              </a>{" "}
              &{" "}
              <a
                href="https://loro.dev"
                className="underline"
                target="_blank"
                rel="noreferrer"
              >
                Loro CRDT
              </a>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.map((col) => (
              <div key={col.heading}>
                <h4 className="mb-3 text-sm font-semibold">{col.heading}</h4>
                <ul className="space-y-2">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Laper. {dict.footer.copyright}
        </p>
      </div>
    </footer>
  );
}
