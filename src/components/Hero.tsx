"use client";

import Link from "next/link";
import { ASSETS } from "@/lib/constants";
import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";

export function Hero() {
  const { dict, locale } = useDictionary();
  const startGoogleSignIn = useGoogleSignIn();

  return (
    <section className="w-full pb-12 md:pb-20">
      <div className="flex flex-col gap-6 md:gap-8">
        <div className="max-w-full md:max-w-4xl">
          <h1 className="text-xl font-extralight leading-snug text-primary md:text-3xl md:leading-snug">
            {dict.hero.title}
            <br />
            {dict.hero.titleAccent}
          </h1>
        </div>

        <div className="max-w-full md:max-w-3xl">
          <p className="text-sm font-light leading-normal text-muted-foreground md:text-lg md:leading-snug">
            {dict.hero.description}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <Button
              variant="prismatic"
              size="large"
              onClick={() => startGoogleSignIn()}
            >
              {dict.nav.getStarted}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground/60">
            {dict.hero.termsPrefix}{" "}
            <Link
              href={localePath(locale, "legal/terms")}
              className="transition-colors hover:text-muted-foreground"
            >
              {dict.hero.terms}
            </Link>{" "}
            {dict.hero.and}{" "}
            <Link
              href={localePath(locale, "legal/privacy")}
              className="transition-colors hover:text-muted-foreground"
            >
              {dict.hero.privacy}
            </Link>
          </p>
        </div>

        <div className="mt-3 md:mt-4">
          <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-muted/30 shadow-[0_24px_80px_-24px_rgba(26,74,53,0.15)]">
            <video
              className="aspect-[21/9] w-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              poster={ASSETS.heroPoster}
            >
              <source src={ASSETS.heroVideo} type="video/mp4" />
            </video>
          </div>
        </div>
      </div>
    </section>
  );
}
