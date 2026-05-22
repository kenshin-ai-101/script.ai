"use client";

import type { ReactNode } from "react";

import { MODULE_DEMO_ASSETS } from "@/lib/constants";

type ScriptEditorCanvasProps = {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

/** Production script stage — white stage with a centered textured page. */
export function ScriptEditorCanvas({
  header,
  footer,
  children,
}: ScriptEditorCanvasProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="relative min-h-0 flex-1 overflow-y-auto bg-background">
        <div className="relative mx-auto flex min-h-full w-full max-w-[54rem] flex-col px-6 py-8 md:px-14 md:py-10">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 top-16 overflow-hidden bg-muted/20">
            <div
              aria-hidden
              className="absolute inset-0 opacity-30 mix-blend-multiply"
              style={{
                backgroundImage: `url(${MODULE_DEMO_ASSETS.paperBackground})`,
                backgroundRepeat: "repeat",
              }}
            />
          </div>
          <div className="relative flex min-h-full flex-1 flex-col">
            {header}
            <div className="relative min-h-[52vh] flex-1">{children}</div>
          </div>
        </div>
      </div>
      {footer}
    </div>
  );
}
