"use client";

import { useDictionary } from "@/i18n/dictionary-context";
import { MODULE_DEMO_ASSETS } from "@/lib/constants";

const GRID_SCALE = 0.5;

const dotGridStyle = {
  backgroundImage:
    "radial-gradient(circle at center, rgba(130, 130, 130, 0.35) 1px, transparent 1px)",
  backgroundSize: "14px 14px",
  backgroundPosition: "center center",
} as const;

function StoryboardShotCard({
  shotNumber,
  size,
  description,
}: {
  shotNumber: string;
  size: string;
  description: string;
}) {
  return (
    <div className="w-64 overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex aspect-video w-full items-center justify-center bg-muted">
        <span className="font-mono text-3xl text-muted-foreground/30">{shotNumber}</span>
      </div>
      <div className="space-y-1 p-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-medium text-muted-foreground">
            01-{shotNumber}
          </span>
          <span className="text-xs font-medium text-foreground">{size}</span>
        </div>
        <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

export function StoryboardDemo() {
  const { dict } = useDictionary();
  const demo = dict.modules.storyboard.demo;

  return (
    <div
      className="h-96 w-full rounded-lg bg-cover bg-center p-4 md:h-[45rem] md:p-12"
      style={{
        backgroundImage: `url(${MODULE_DEMO_ASSETS.storyboardFrameBackground})`,
      }}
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
              {dict.modules.storyboard.label}
            </p>
          </div>
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden" style={dotGridStyle}>
          <div
            className="absolute flex h-full w-full items-center justify-center"
            style={{ transform: `scale(${GRID_SCALE})` }}
          >
            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: "repeat(4, auto)",
                gridTemplateRows: "repeat(2, auto)",
              }}
            >
              {demo.shots.map((shot, index) => (
                <StoryboardShotCard
                  key={shot.id}
                  shotNumber={String(index + 1).padStart(2, "0")}
                  size={shot.size}
                  description={shot.description}
                />
              ))}
            </div>
          </div>

          <div className="absolute left-3 top-3 z-[3] rounded bg-background/80 px-3 py-1.5 text-xs text-muted-foreground">
            {demo.sceneHeader}
          </div>
          <div className="absolute bottom-3 right-3 z-[3] rounded bg-background/80 px-2 py-1 text-xs text-muted-foreground">
            {demo.shotsCount}
          </div>
        </div>
      </div>
    </div>
  );
}
