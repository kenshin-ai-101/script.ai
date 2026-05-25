"use client";

import type { ReactNode } from "react";

type ScriptEditorCanvasProps = {
  footer?: ReactNode;
  children: ReactNode;
};

/** Production script stage — scroll shell with centered page column. */
export function ScriptEditorCanvas({
  footer,
  children,
}: ScriptEditorCanvasProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        data-script-scroll
        className="relative min-h-0 flex-1 overflow-y-auto bg-background"
      >
        <div className="mx-auto w-full max-w-[51rem] px-4 py-4 md:py-6 lg:px-0 lg:py-8">
          {children}
        </div>
      </div>
      {footer}
    </div>
  );
}
