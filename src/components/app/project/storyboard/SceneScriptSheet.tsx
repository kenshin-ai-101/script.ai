"use client";

import { createPortal } from "react-dom";
import { ScrollText, X } from "lucide-react";

type SceneScriptSheetLabels = {
  title: string;
  close: string;
  empty: string;
  openInScript: string;
};

type SceneScriptSheetProps = {
  sceneTitle: string;
  scriptText: string;
  labels: SceneScriptSheetLabels;
  onClose: () => void;
  onOpenInScript?: () => void;
};

export function SceneScriptSheet({
  sceneTitle,
  scriptText,
  labels,
  onClose,
  onOpenInScript,
}: SceneScriptSheetProps) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]">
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
        className="relative flex max-h-[min(80vh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#e1e7e4] bg-[#fcfdfc] shadow-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[#e1e7e4] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[#89928e]">
              <ScrollText className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <p className="text-[11px] font-medium uppercase tracking-[0.08em]">
                {labels.title}
              </p>
            </div>
            <h2
              id="scene-script-title"
              className="mt-1 truncate text-base font-medium text-[#111817]"
            >
              {sceneTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6b7280] hover:bg-[#f4f6f5] hover:text-[#111817]"
            aria-label={labels.close}
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {scriptText.trim() ? (
            <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed text-[#374151]">
              {scriptText}
            </pre>
          ) : (
            <p className="text-sm text-[#89928e]">{labels.empty}</p>
          )}
        </div>

        {onOpenInScript ? (
          <footer className="flex shrink-0 justify-end gap-2 border-t border-[#e1e7e4] px-5 py-3">
            <button
              type="button"
              onClick={onOpenInScript}
              className="inline-flex h-9 items-center rounded-lg bg-[#111817] px-4 text-sm font-medium text-white hover:bg-[#1f2624]"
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
