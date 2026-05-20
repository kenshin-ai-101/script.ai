"use client";

import { Button } from "@/components/ui/Button";
import { HeroVideoPreview } from "@/components/HeroVideoPreview";
import { useDictionary } from "@/i18n/dictionary-context";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";

export function Hero() {
  const { dict } = useDictionary();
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

        <div className="flex items-center gap-3">
          <Button
            variant="prismatic"
            size="large"
            onClick={() => startGoogleSignIn()}
          >
            {dict.nav.getStarted}
          </Button>
        </div>

        <div className="mt-3 md:mt-4">
          <HeroVideoPreview />
        </div>
      </div>
    </section>
  );
}
