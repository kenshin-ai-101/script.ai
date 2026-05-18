"use client";

import Image from "next/image";
import { BarChart3, Clock, FileText, ListChecks, Pencil } from "lucide-react";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  MODULE_DEMO_ASSETS,
  MODULE_DEMO_CHARACTER_COLORS,
} from "@/lib/constants";

const POSTER_WIDTH = 180;
const POSTER_HEIGHT = 240;

const dotGridStyle = {
  backgroundImage:
    "radial-gradient(circle at center, rgba(130, 130, 130, 0.35) 1px, transparent 1px)",
  backgroundSize: "14px 14px",
  backgroundPosition: "center center",
} as const;

const cardShell =
  "pointer-events-auto overflow-hidden border border-border bg-card shadow-sm";

function characterGradient(hex: string) {
  const normalized = hex.replace("#", "");
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  const darker = `rgb(${Math.round(r * 0.8)}, ${Math.round(g * 0.8)}, ${Math.round(b * 0.8)})`;
  const lighter = `rgb(${Math.min(255, Math.round(r * 1.2))}, ${Math.min(255, Math.round(g * 1.2))}, ${Math.min(255, Math.round(b * 1.2))})`;
  return `linear-gradient(180deg, ${lighter} 0%, ${darker} 100%)`;
}

function Badge({
  children,
  numeric = false,
}: {
  children: React.ReactNode;
  numeric?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] text-muted-foreground ${
        numeric ? "tabular-nums" : ""
      }`}
    >
      {children}
    </span>
  );
}

function EditAction({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="flex w-full items-center justify-center gap-1 rounded-md bg-muted/80 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
    >
      <Pencil className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function ShowcaseCrosshair() {
  return (
    <>
      <div
        className="pointer-events-none absolute"
        style={{
          left: -2000,
          top: "50%",
          width: 4000,
          height: 2,
          transform: "translateY(-1px)",
          background:
            "linear-gradient(90deg, transparent 0%, var(--foreground) 20%, var(--muted-foreground) 50%, var(--foreground) 80%, transparent 100%)",
          opacity: 0.35,
        }}
      />
      <div
        className="pointer-events-none absolute"
        style={{
          left: "50%",
          top: -2000,
          width: 2,
          height: 4000,
          transform: "translateX(-1px)",
          background:
            "linear-gradient(180deg, transparent 0%, var(--foreground) 20%, var(--muted-foreground) 50%, var(--foreground) 80%, transparent 100%)",
          opacity: 0.35,
        }}
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: 10,
          height: 10,
          borderRadius: "50%",
          background: "var(--muted-foreground)",
          opacity: 0.5,
        }}
      />
    </>
  );
}

function ProjectCard({ style }: { style: React.CSSProperties }) {
  const { dict } = useDictionary();
  const d = dict.modules.advisorTeam.demo.project;

  return (
    <div style={{ ...style, width: 460 }} className={`${cardShell} rounded-3xl`}>
      <div className="flex gap-4 p-4">
        <div
          className="relative shrink-0 overflow-hidden rounded-lg"
          style={{ width: POSTER_WIDTH, height: POSTER_HEIGHT }}
        >
          <Image
            src={MODULE_DEMO_ASSETS.bitterMoonPoster}
            alt=""
            width={POSTER_WIDTH}
            height={POSTER_HEIGHT}
            className="h-full w-full object-cover"
            sizes={`${POSTER_WIDTH}px`}
            unoptimized
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <h4 className="mb-2 line-clamp-2 text-base font-bold leading-tight text-foreground">
            {d.title}
          </h4>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {d.genres.map((genre) => (
              <Badge key={genre}>{genre}</Badge>
            ))}
          </div>
          <p className="line-clamp-5 flex-1 text-xs leading-relaxed text-muted-foreground">
            {d.description}
          </p>
        </div>
      </div>
      <div className="px-4 pb-4">
        <EditAction label={d.edit} />
      </div>
    </div>
  );
}

function CharacterCard({
  style,
  index,
}: {
  style: React.CSSProperties;
  index: number;
}) {
  const { dict } = useDictionary();
  const character = dict.modules.advisorTeam.demo.characters.items[index];
  const color = MODULE_DEMO_CHARACTER_COLORS[index] ?? "#4f46e5";

  return (
    <div
      style={{ ...style, width: 240 }}
      className={`${cardShell} flex flex-col rounded-3xl`}
    >
      <div className="p-2">
        <div
          className="relative aspect-square w-full overflow-hidden rounded-2xl"
          style={{ background: characterGradient(color) }}
        >
          <Image
            src={MODULE_DEMO_ASSETS.characters[index]}
            alt=""
            fill
            className="object-cover"
            sizes="240px"
            unoptimized
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3">
            <p className="truncate text-sm font-bold leading-tight text-white">
              {character.name}
            </p>
            <p className="mt-0.5 truncate text-xs text-white/80">{character.meta}</p>
          </div>
        </div>
      </div>
      <p className="line-clamp-4 flex-1 px-3 text-xs leading-relaxed text-muted-foreground">
        {character.bio}
      </p>
      <div className="px-3 pb-3">
        <EditAction label={character.edit} />
      </div>
    </div>
  );
}

function OutlineCard({ style }: { style: React.CSSProperties }) {
  const { dict } = useDictionary();
  const d = dict.modules.advisorTeam.demo.outline;

  return (
    <div style={{ ...style, width: 320 }} className={`${cardShell} rounded-2xl`}>
      <div className="border-b border-border/70 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge>
            <FileText className="h-3 w-3" />
            {d.label}
          </Badge>
          <Badge numeric>
            <ListChecks className="h-3 w-3" />
            {d.wordCount}
          </Badge>
        </div>
      </div>
      <div className="max-h-48 space-y-1 overflow-hidden px-3 py-2">
        {d.acts.map((act) => (
          <div key={act.title}>
            <p className="text-sm font-bold leading-relaxed text-foreground">{act.title}</p>
            {act.scenes.map((scene) => (
              <div key={scene.title} className="pl-2">
                <p className="text-xs font-semibold leading-relaxed text-foreground">
                  {scene.title}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {scene.description}
                </p>
              </div>
            ))}
          </div>
        ))}
        <p className="pt-1 text-xs text-muted-foreground">{d.more}</p>
      </div>
      <div className="px-3 pb-3">
        <EditAction label={d.edit} />
      </div>
    </div>
  );
}

function BeatCard({
  style,
  index,
}: {
  style: React.CSSProperties;
  index: number;
}) {
  const { dict } = useDictionary();
  const beat = dict.modules.advisorTeam.demo.beats.items[index];

  return (
    <div style={{ ...style, width: 280 }} className={`${cardShell} rounded-2xl`}>
      <div className="px-3 pb-2 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge>
            <BarChart3 className="h-3 w-3" />
            {beat.badge}
          </Badge>
          <Badge numeric>
            <Clock className="h-3 w-3" />
            {beat.minutes}
          </Badge>
          <Badge numeric>
            <Clock className="h-3 w-3" />
            {beat.duration}
          </Badge>
        </div>
      </div>
      <div className="px-3 pb-2">
        <h4 className="line-clamp-1 text-sm font-semibold leading-tight text-foreground">
          {beat.title}
        </h4>
      </div>
      <div className="px-3 pb-3">
        <p className="text-xs leading-relaxed text-muted-foreground">{beat.description}</p>
        {beat.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1 border-t border-border pt-2">
            {beat.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>
        )}
      </div>
      <div className="px-3 pb-3">
        <EditAction label={beat.edit} />
      </div>
    </div>
  );
}

export function AdvisorTeamDemo() {
  const { dict } = useDictionary();
  const characters = dict.modules.advisorTeam.demo.characters.items;
  const beats = dict.modules.advisorTeam.demo.beats.items;

  return (
    <div
      className="h-96 w-full rounded-lg bg-cover bg-center p-4 md:h-[45rem] md:p-12"
      style={{ backgroundImage: `url(${MODULE_DEMO_ASSETS.frameBackground})` }}
    >
      <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-border/20 bg-card shadow-[var(--shadow-lg)]">
        <div className="flex h-9 shrink-0 items-center border-b border-border/20 px-2 md:h-10">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-1.5">
              <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
              <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
              <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
            </div>
            <p className="text-xs text-muted-foreground opacity-70 md:text-sm">
              {dict.modules.advisorTeam.label}
            </p>
          </div>
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden" style={dotGridStyle}>
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ transform: "scale(0.55)" }}
          >
            <ShowcaseCrosshair />
            <div className="relative" style={{ width: 0, height: 0 }}>
              <ProjectCard style={{ position: "absolute", right: 60, bottom: 60 }} />
              {characters.map((character, index) => (
                <CharacterCard
                  key={character.name}
                  index={index}
                  style={{ position: "absolute", left: 60 + 260 * index, bottom: 60 }}
                />
              ))}
              {beats.map((beat, index) => (
                <BeatCard
                  key={beat.title}
                  index={index}
                  style={{ position: "absolute", left: 60 + 300 * index, top: 60 }}
                />
              ))}
              <OutlineCard style={{ position: "absolute", right: 60, top: 60 }} />
            </div>
          </div>

          <span className="absolute bottom-3 right-3 rounded bg-background/80 px-2 py-1 text-xs text-muted-foreground">
            {dict.modules.advisorTeam.demo.zoom}
          </span>
        </div>
      </div>
    </div>
  );
}
