"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Film, MessageCircle, Pencil, Sparkles } from "lucide-react";
import { TriangleConnectionLines } from "@/components/TriangleConnectionLines";
import { TurbulentSketchBorder } from "@/components/TurbulentSketchBorder";
import { useDictionary } from "@/i18n/dictionary-context";
import { MODULE_DEMO_ASSETS } from "@/lib/constants";

const CARD_WIDTH = 256;
const SCALE = 0.55;

const dotGridStyle = {
  backgroundImage:
    "radial-gradient(circle at center, rgba(130, 130, 130, 0.35) 1px, transparent 1px)",
  backgroundSize: "14px 14px",
  backgroundPosition: "center center",
} as const;

const CHARACTER_GRADIENTS = [
  "linear-gradient(180deg, rgb(95, 84, 255) 0%, rgb(63, 56, 183) 100%)",
  "linear-gradient(180deg, rgb(255, 46, 46) 0%, rgb(176, 30, 30) 100%)",
  "linear-gradient(180deg, rgb(6, 180, 126) 0%, rgb(4, 120, 84) 100%)",
] as const;

function StatBadge({
  icon: Icon,
  children,
}: {
  icon: typeof Film;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-border/80 bg-background px-1.5 text-xs text-foreground shadow-sm">
      <Icon className="h-3 w-3 shrink-0" aria-hidden />
      {children}
    </span>
  );
}

function CharacterCard({ index }: { index: number }) {
  const { dict } = useDictionary();
  const character = dict.modules.relations.demo.characters[index];

  return (
    <TurbulentSketchBorder isActive speed={0.8} className="rounded-3xl">
      <div
        className="relative flex flex-col overflow-hidden rounded-3xl border border-border/60 bg-background shadow-sm transition-[transform,box-shadow] hover:scale-[1.02] active:scale-[0.98]"
        style={{ width: CARD_WIDTH }}
      >
        <div className="w-full p-2">
          <div
            className="relative aspect-square w-full overflow-hidden rounded-2xl"
            style={{ background: CHARACTER_GRADIENTS[index] }}
          >
            <Image
              src={MODULE_DEMO_ASSETS.characters[index]}
              alt=""
              fill
              className="object-cover"
              sizes={`${CARD_WIDTH}px`}
              unoptimized
            />
            <div className="absolute inset-x-0 bottom-0 w-full bg-gradient-to-t from-black/60 to-transparent p-3">
              <p className="truncate text-base font-semibold leading-tight text-white">
                {character.name}
              </p>
              <p className="mt-0.5 text-base text-white/80">{character.meta}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 px-3 pb-2">
          <StatBadge icon={Film}>{character.scenes}</StatBadge>
          <StatBadge icon={MessageCircle}>{character.lines}</StatBadge>
        </div>
        <p className="line-clamp-4 flex-1 px-3 pb-2 text-base leading-relaxed text-muted-foreground">
          {character.bio}
        </p>
        <div className="flex gap-2 px-3 pb-3">
          <button
            type="button"
            className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-border bg-background px-2.5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            {character.generate}
          </button>
          <button
            type="button"
            className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-border bg-background px-2.5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            {character.edit}
          </button>
        </div>
      </div>
    </TurbulentSketchBorder>
  );
}

export function CharacterRelationsDemo() {
  const { dict } = useDictionary();
  const demo = dict.modules.relations.demo;
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const edges = demo.edges.map((edge) => ({
    from: edge.from,
    to: edge.to,
    label: edge.label,
  }));

  useEffect(() => {
    const measure = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      setSize({ width: rect.width, height: rect.height });
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div
      className="h-96 w-full rounded-lg bg-cover bg-center p-4 md:h-[45rem] md:p-12"
      style={{
        backgroundImage: `url(${MODULE_DEMO_ASSETS.relationsFrameBackground})`,
      }}
    >
      <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-border/20 bg-card shadow-[var(--shadow-lg)]">
        <div className="flex h-9 shrink-0 items-center border-b border-border/20 px-2 md:h-10">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
            <p className="text-xs text-muted-foreground opacity-70 md:text-sm">
              {dict.modules.relations.label}
            </p>
          </div>
        </div>

        <div
          ref={containerRef}
          className="relative min-h-0 flex-1 overflow-hidden"
          style={dotGridStyle}
        >
          <TriangleConnectionLines
            containerWidth={size.width}
            containerHeight={size.height}
            edges={edges}
          />

          <div className="absolute inset-0" style={{ zIndex: 2 }}>
            <div
              className="absolute"
              style={{
                left: 48,
                bottom: 48,
                transform: `scale(${SCALE})`,
                transformOrigin: "bottom left",
              }}
            >
              <CharacterCard index={0} />
            </div>
            <div
              className="absolute"
              style={{
                right: 48,
                bottom: 48,
                transform: `scale(${SCALE})`,
                transformOrigin: "bottom right",
              }}
            >
              <CharacterCard index={1} />
            </div>
            <div
              className="absolute"
              style={{
                left: "50%",
                top: 48,
                transform: `translateX(-50%) scale(${SCALE})`,
                transformOrigin: "top center",
              }}
            >
              <CharacterCard index={2} />
            </div>
          </div>

          <div className="absolute bottom-3 left-3 z-[3] flex items-center gap-2 rounded bg-background/80 px-2 py-1 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            {demo.networkLabel}
          </div>
          <div className="absolute bottom-3 right-3 z-[3] rounded bg-background/80 px-2 py-1 text-xs text-muted-foreground">
            {demo.relationsCount}
          </div>
        </div>
      </div>
    </div>
  );
}
