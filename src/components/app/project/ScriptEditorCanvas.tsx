"use client";

import type { ReactNode } from "react";

import { MODULE_DEMO_ASSETS } from "@/lib/constants";

type ScriptEditorCanvasProps = {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

/** Production script stage — full-height editor with optional paper texture. */
export function ScriptEditorCanvas({
  header,
  footer,
  children,
}: ScriptEditorCanvasProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="relative min-h-0 flex-1 overflow-y-auto bg-muted/30">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-30 mix-blend-multiply"
          style={{
            backgroundImage: `url(${MODULE_DEMO_ASSETS.paperBackground})`,
            backgroundRepeat: "repeat",
          }}
        />
        <div className="relative mx-auto flex min-h-full w-full max-w-[48rem] flex-col px-6 py-8 md:px-12 md:py-10">
          {header}
          <div className="relative min-h-[52vh] flex-1">{children}</div>
        </div>
      </div>
      {footer}
    </div>
  );
}
