"use client";

import { useEffect, useRef, useState } from "react";
import { Globe } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { localeOptions, locales, type Locale } from "@/i18n/config";
import { useDictionary } from "@/i18n/dictionary-context";

export function LocaleSwitcher() {
  const { locale } = useDictionary();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = localeOptions[locale];

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const switchLocale = (next: Locale) => {
    const segments = pathname.split("/");
    segments[1] = next;
    document.cookie = `NEXT_LOCALE=${next};path=/;max-age=31536000`;
    router.push(segments.join("/") || `/${next}`);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative hidden sm:block">
      <Button
        type="button"
        variant="secondary"
        size="small"
        aria-expanded={open}
        aria-haspopup="listbox"
        className="!gap-1.5"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="inline-flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5 shrink-0 opacity-80" strokeWidth={2.5} />
          {current.short}
        </span>
      </Button>
      {open && (
        <div
          role="listbox"
          className="absolute right-0 top-full z-50 mt-1.5 min-w-40 overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-lg"
        >
          {locales.map((l) => {
            const option = localeOptions[l];
            const active = l === locale;
            return (
              <button
                key={l}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => switchLocale(l)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm leading-normal transition-colors hover:bg-accent ${
                  active
                    ? "font-semibold text-chart-4"
                    : "font-normal text-foreground"
                }`}
              >
                <span
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center text-base leading-none"
                  aria-hidden
                >
                  {option.flag}
                </span>
                <span className="truncate">{option.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
