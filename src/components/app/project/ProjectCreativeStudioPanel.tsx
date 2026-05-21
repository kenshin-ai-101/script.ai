"use client";

import { useState } from "react";

import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  ASSETS_STUDIO_CATEGORIES,
  ASSETS_STUDIO_TOOLS,
  type AssetsStudioToolId,
} from "@/lib/assets-studio-tools";

/** Production Creative Studio panel (320px) on the assets dimension. */
export function ProjectCreativeStudioPanel() {
  const { dict } = useDictionary();
  const a = dict.app.project.assets;
  const [selectedTool, setSelectedTool] =
    useState<AssetsStudioToolId>("scene_dramatization");

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ProjectPanelToolbar title={a.creativeStudio} noDivider />

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-5">
          {ASSETS_STUDIO_CATEGORIES.map((category) => {
            const tools = ASSETS_STUDIO_TOOLS.filter(
              (tool) => tool.category === category,
            );
            return (
              <div key={category} className="space-y-2">
                <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground/70">
                  {a.categories[category]}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {tools.map((tool) => {
                    const Icon = tool.icon;
                    const active = selectedTool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setSelectedTool(tool.id)}
                        className={[
                          "flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors",
                          active
                            ? "border-violet-300/60 bg-violet-50/80 shadow-sm"
                            : "border-border/60 bg-background hover:bg-muted/40",
                        ].join(" ")}
                      >
                        <span
                          className={[
                            "inline-flex h-8 w-8 items-center justify-center rounded-lg",
                            active
                              ? "bg-violet-100 text-violet-700"
                              : "bg-muted text-muted-foreground",
                          ].join(" ")}
                        >
                          <Icon className="h-4 w-4" strokeWidth={1.75} />
                        </span>
                        <span className="text-sm font-medium leading-tight text-foreground">
                          {a.tools[tool.nameKey]}
                        </span>
                        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                          {a.categories[category]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
