"use client";

import type { ReactNode } from "react";

import { MODULE_DEMO_ASSETS } from "@/lib/constants";

const DOT_GRID_STYLE = {
  backgroundImage:
    "radial-gradient(circle at center, rgba(130, 130, 130, 0.35) 1px, transparent 1px)",
  backgroundSize: "14px 14px",
  backgroundPosition: "center center",
} as const;

type ScriptEditorCanvasProps = {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

/** Dot-grid workspace + paper page (matches production script view / landing demo). */
export function ScriptEditorCanvas({
  header,
  footer,
  children,
}: ScriptEditorCanvasProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border/20 bg-card shadow-[var(--shadow-lg)]">
      <div className="flex h-9 shrink-0 items-center border-b border-border/20 px-2 md:h-10">
        <div className="flex w-full items-center gap-3">
          <div className="flex items-center gap-1.5 px-1.5">
            <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
          </div>
          <p className="flex-1 truncate text-center text-xs text-muted-foreground opacity-70 md:text-sm">
            Laper
          </p>
          <span className="w-[52px] shrink-0 md:w-[60px]" aria-hidden />
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto" style={DOT_GRID_STYLE}>
        <div className="flex min-h-full flex-col items-center p-4 md:p-8">
          <div className="relative w-full max-w-2xl">
            <div className="relative min-h-[28rem] rounded-sm bg-muted px-8 py-8 shadow-lg md:min-h-[32rem] md:px-16 md:py-12">
              {header}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-sm opacity-30 mix-blend-multiply"
                style={{
                  backgroundImage: `url(${MODULE_DEMO_ASSETS.paperBackground})`,
                  backgroundRepeat: "repeat",
                }}
              />
              <div className="relative">{children}</div>
            </div>
          </div>
        </div>
      </div>

      {footer}
    </div>
  );
}
