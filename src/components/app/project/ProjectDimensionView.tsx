"use client";

import { useDictionary } from "@/i18n/dictionary-context";
import type { ProjectDimensionId } from "@/lib/project-dimensions";

type ProjectDimensionViewProps = {
  dimension: ProjectDimensionId;
};

/** Main stage placeholder for ClassicProject modules not yet ported. */
export function ProjectDimensionView({ dimension }: ProjectDimensionViewProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
      <p className="text-base font-medium text-foreground">{p.dimensions[dimension]}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{p.moduleComingSoon}</p>
    </div>
  );
}
