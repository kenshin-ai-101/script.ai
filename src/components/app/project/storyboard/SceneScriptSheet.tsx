"use client";

import { createPortal } from "react-dom";
import type { Descendant } from "slate";
import { X } from "lucide-react";

import { SceneScriptReadOnly } from "@/components/app/project/storyboard/SceneScriptReadOnly";
import type { ScriptFormat } from "@/lib/project-script-ui";
import { MODULE_DEMO_ASSETS } from "@/lib/constants";
import { extractPlateText } from "@/lib/laper-script";

type SceneScriptSheetLabels = {
  title: string;
  description: string;
  close: string;
  empty: string;
  openInScript: string;
};

type SceneScriptSheetProps = {
  sceneTitle: string;
  scriptNodes: Descendant[];
  scriptFormat?: ScriptFormat;
  labels: SceneScriptSheetLabels;
  onClose: () => void;
  onOpenInScript?: () => void;
};

function hasScriptContent(nodes: Descendant[]) {
  return nodes.some((node) => extractPlateText(node).trim().length > 0);
}

/** Production-style read-only scene script modal (ScriptReadOnlyModal). */
export function SceneScriptSheet({
  sceneTitle,
  scriptNodes,
  scriptFormat = "hollywood",
  labels,
  onClose,
  onOpenInScript,
}: SceneScriptSheetProps) {
  if (typeof document === "undefined") return null;

  const hasContent = hasScriptContent(scriptNodes);

  return createPortal(
    <div className="fixed inset-0 z-[2100] flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]">
      <button
        type="button"
        className="absolute inset-0"
        aria-label={labels.close}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scene-script-title"
        className="relative flex h-[min(calc(100vh-2rem),900px)] w-full max-w-[56rem] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div className="min-w-0">
            <h2
              id="scene-script-title"
              className="text-lg font-medium tracking-tight text-foreground"
            >
              {labels.title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {labels.description}
            </p>
            <p className="mt-2 truncate text-sm font-medium text-foreground/80">
              {sceneTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={labels.close}
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </header>

        <div
          data-script-scroll
          className="min-h-0 flex-1 overflow-y-auto bg-background"
        >
          {hasContent ? (
            <div className="mx-auto w-full max-w-[51rem] px-4 py-6 lg:px-0">
              <div className="relative min-h-[40rem] overflow-hidden rounded-2xl bg-muted py-8 shadow-lg md:py-10 lg:py-12">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-0 opacity-[0.35] mix-blend-multiply"
                  style={{
                    backgroundImage: `url(${MODULE_DEMO_ASSETS.paperBackground})`,
                    backgroundRepeat: "repeat",
                    filter: "contrast(1.2)",
                  }}
                />
                <SceneScriptReadOnly
                  nodes={scriptNodes}
                  scriptFormat={scriptFormat}
                />
              </div>
            </div>
          ) : (
            <div className="flex min-h-[20rem] items-center justify-center px-6 py-12">
              <p className="text-sm text-muted-foreground">{labels.empty}</p>
            </div>
          )}
        </div>

        {onOpenInScript ? (
          <footer className="flex shrink-0 justify-end gap-2 border-t border-border px-6 py-4">
            <button
              type="button"
              onClick={onOpenInScript}
              className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/90"
            >
              {labels.openInScript}
            </button>
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
