"use client";

import { useMemo } from "react";

import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  LOCATION_TYPE,
  TIME_OF_DAY,
  type LocationType,
  type TimeOfDay,
} from "@/lib/laper-loro/schema";

/** Scenes dimension — edit Loro scene records (linked to script headings). */
export function ScenesDimensionView() {
  const { dict } = useDictionary();
  const p = dict.app.project.scenes;
  const { projectDoc, episodeId, selectedSceneId, persist } = useProjectScript();

  const scenes = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listScenes(episodeId);
  }, [projectDoc, episodeId]);

  const locations = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listLocations();
  }, [projectDoc]);

  const scene =
    scenes.find((s) => s.id === selectedSceneId) ?? scenes[0] ?? null;

  const update = async (patch: Partial<typeof scene>) => {
    if (!projectDoc || !scene) return;
    projectDoc.upsertScene(episodeId, { ...scene, ...patch });
    await persist();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ProjectPanelToolbar title={dict.app.project.dimensions.scenes} />
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        {scene ? (
          <form className="mx-auto flex max-w-lg flex-col gap-4">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{p.name}</span>
              <input
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={scene.name}
                onChange={(e) => void update({ name: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{p.location}</span>
              <select
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={scene.locationId ?? ""}
                onChange={(e) =>
                  void update({
                    locationId: e.target.value || undefined,
                  })
                }
              >
                <option value="">{p.noLocation}</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{p.locationTypeLabel}</span>
              <select
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={scene.locationType ?? LOCATION_TYPE.INT}
                onChange={(e) =>
                  void update({
                    locationType: e.target.value as LocationType,
                  })
                }
              >
                {Object.values(LOCATION_TYPE).map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{p.timeOfDayLabel}</span>
              <select
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={scene.timeOfDay ?? TIME_OF_DAY.DAY}
                onChange={(e) =>
                  void update({ timeOfDay: e.target.value as TimeOfDay })
                }
              >
                {Object.values(TIME_OF_DAY).map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{p.description}</span>
              <textarea
                className="min-h-[120px] rounded-lg border border-border bg-background px-3 py-2"
                value={scene.description ?? ""}
                onChange={(e) => void update({ description: e.target.value })}
              />
            </label>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">{dict.app.project.emptyScenes}</p>
        )}
      </div>
    </div>
  );
}
