"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { ProjectCollabPanel } from "@/components/app/project/collab/ProjectCollabPanel";
import { useDictionary } from "@/i18n/dictionary-context";

type ProjectShareModalProps = {
  projectId: string;
  onClose: () => void;
};

/** Production `Nr` — header share dialog wrapping the collab panel. */
export function ProjectShareModal({ projectId, onClose }: ProjectShareModalProps) {
  const { dict } = useDictionary();
  const c = dict.collab;
  const closeLabel = dict.app.modals.close;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[2100] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={closeLabel}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-[560px] overflow-hidden rounded-2xl border border-border bg-background shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-8 py-5">
          <div>
            <h1 className="mb-1.5 text-2xl font-medium text-foreground">
              {c.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {c.shareModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent"
            aria-label={closeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-8 pb-6">
          <ProjectCollabPanel projectId={projectId} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
