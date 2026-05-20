"use client";

import { useMemo } from "react";

import { useDictionary } from "@/i18n/dictionary-context";
import { extractScenesFromPlate } from "@/lib/plate-scenes";
import {
  getProjectDimension,
  type ProjectDimensionId,
} from "@/lib/project-dimensions";
import { useProjectScript } from "@/components/app/project/project-script-context";

type ProjectListPanelProps = {
  dimension: ProjectDimensionId;
  projectTitle: string;
};

/** Production middle column — dimension list (scenes for script). */
export function ProjectListPanel({
  dimension,
  projectTitle,
}: ProjectListPanelProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const config = getProjectDimension(dimension);
  const listTitle = p.listTitles[config.listTitleKey];
  const showScenes = dimension === "script" || dimension === "scenes";

  const { plateValue } = useProjectScript();

  const scenes = useMemo(() => {
    if (!showScenes || !plateValue) return [];
    return extractScenesFromPlate(plateValue);
  }, [plateValue, showScenes]);

  return (
    <aside className="flex w-[240px] min-w-[240px] shrink-0 flex-col border-r border-border/50 bg-background">
      <div className="flex h-9 items-center border-b border-border/50 px-3">
        <span className="truncate text-sm font-medium text-foreground">
          {listTitle}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {showScenes ? (
          <ul className="flex flex-col gap-0.5">
            {scenes.map((scene, index) => (
              <li key={scene.id}>
                <button
                  type="button"
                  className={[
                    "flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm transition-colors",
                    index === 0
                      ? "bg-sidebar-accent text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  ].join(" ")}
                >
                  <span className="line-clamp-2 font-medium uppercase leading-snug">
                    {scene.heading}
                  </span>
                </button>
              </li>
            ))}
            {scenes.length === 0 ? (
              <p className="px-2 py-4 text-xs text-muted-foreground">
                {p.emptyScenes}
              </p>
            ) : null}
          </ul>
        ) : (
          <div className="flex flex-col gap-2 px-2 py-6">
            <p className="text-sm font-medium text-foreground">{projectTitle}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {p.moduleComingSoon}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
