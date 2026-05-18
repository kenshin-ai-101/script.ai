"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  FOOTER_CONNECT_LINKS,
  FOOTER_MY_WORKS_LINKS,
} from "@/lib/footer-links";
import { localePath } from "@/lib/paths";

export function Footer() {
  const { dict, locale } = useDictionary();

  const columns: {
    heading: string;
    links: {
      label: string;
      href: string;
      external?: boolean;
      title?: string;
    }[];
  }[] = [
    {
      heading: dict.footer.product,
      links: [
        { label: dict.footer.featuresLink, href: localePath(locale, "features") },
        { label: dict.nav.pricing, href: localePath(locale, "pricing") },
      ],
    },
    {
      heading: dict.footer.resources,
      links: [
        {
          label: dict.footer.changelog,
          href: localePath(locale, "changelog"),
        },
        {
          label: dict.whatsNew.title,
          href: localePath(locale, "recent-highlights"),
        },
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
        { label: dict.hero.terms, href: localePath(locale, "legal/terms") },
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
    {
      heading: dict.footer.connect,
      links: FOOTER_CONNECT_LINKS.map((link) => ({
        label: `${link.label} ↗`,
        href: link.href,
        external: link.external,
      })),
    },
    {
      heading: dict.footer.myWorks,
      links: FOOTER_MY_WORKS_LINKS.map((link) => ({
        label: `${link.label} ↗`,
        href: link.href,
        external: link.external,
        title: link.title,
      })),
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
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
            {columns.map((col) => (
              <div key={col.heading}>
                <h4 className="mb-1 pb-1 text-base font-normal leading-normal text-muted-foreground">
                  {col.heading}
                </h4>
                <ul className="space-y-0">
                  {col.links.map((link) => (
                    <li key={link.label} className="py-1">
                      {link.external ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={link.title}
                          className="text-base font-normal leading-normal text-foreground transition-colors hover:text-primary"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="text-base font-normal leading-normal text-foreground transition-colors hover:text-primary"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <span className="text-base font-normal leading-normal text-muted-foreground">
            © {new Date().getFullYear()} Laper, Inc.
          </span>
          <div className="text-base font-normal leading-normal text-muted-foreground md:text-right">
            <div>
              100% {dict.footer.builtWith}{" "}
              <a
                href="https://www.anthropic.com/claude-code"
                className="underline transition-colors hover:text-primary"
                target="_blank"
                rel="noreferrer"
              >
                Claude Code
              </a>
            </div>
            <div>
              Powered by{" "}
              <a
                href="https://loro.dev"
                className="underline transition-colors hover:text-primary"
                target="_blank"
                rel="noreferrer"
              >
                Loro CRDT
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}