"use client";

import { motion } from "framer-motion";

import { useDictionary } from "@/i18n/dictionary-context";

export type ProjectScriptLoadingPhase =
  | "bootstrapping"
  | "readyLocal"
  | "readySynced";

const PHASE_CONFIG: Record<
  ProjectScriptLoadingPhase,
  { progress: number; labelKey: string }
> = {
  bootstrapping: { progress: 0.3, labelKey: "loading.bootstrapping" },
  readyLocal: { progress: 0.85, labelKey: "loading.readyLocal" },
  readySynced: { progress: 1, labelKey: "loading.readySynced" },
};

type ProjectScriptLoadingOverlayProps = {
  phase: ProjectScriptLoadingPhase;
};

/** Production `ma` — full-screen script bootstrap overlay. */
export function ProjectScriptLoadingOverlay({
  phase,
}: ProjectScriptLoadingOverlayProps) {
  const { dict } = useDictionary();
  const labels = dict.app.project.loading;
  const { progress, labelKey } = PHASE_CONFIG[phase];
  const label =
    labelKey === "loading.bootstrapping"
      ? labels.bootstrapping
      : labelKey === "loading.readyLocal"
        ? labels.readyLocal
        : labels.readySynced;

  return (
    <div
      className="fixed inset-0 z-[999999] flex items-center justify-center bg-background"
      role="status"
      aria-live="polite"
      aria-busy={phase !== "readySynced"}
    >
      <div className="flex w-full max-w-md flex-col items-center gap-6 px-8">
        <div className="text-display-xl font-bold leading-none text-muted select-none">
          laper.ai
        </div>
        <div className="w-64">
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={false}
              animate={{ width: `${Math.round(progress * 100)}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          </div>
        </div>
        <motion.p
          key={phase}
          className="text-sm text-muted-foreground"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          {label}
        </motion.p>
      </div>
    </div>
  );
}
