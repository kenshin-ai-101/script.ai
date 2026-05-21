"use client";

import { useMemo } from "react";
import { Plus } from "lucide-react";

import { ProjectPanelToolbar } from "@/components/app/project/ProjectPanelToolbar";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  SHOT_MOVEMENT,
  SHOT_SIZE,
  type LoroShot,
  type ShotMovement,
  type ShotSize,
} from "@/lib/laper-loro/schema";

/** Storyboard dimension — Loro `storyboardData` shots per scene (production schema). */
export function StoryboardDimensionView() {
  const { dict } = useDictionary();
  const sb = dict.app.project.storyboard;
  const {
    projectDoc,
    episodeId,
    selectedShotId,
    selectShot,
    deleteShot,
    persist,
    plateValue,
  } = useProjectScript();

  const scenes = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listScenes(episodeId);
  }, [projectDoc, episodeId, plateValue]);

  const shots = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listShots(episodeId);
  }, [projectDoc, episodeId, plateValue]);

  const sceneNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const scene of scenes) {
      map.set(scene.id, scene.name);
    }
    return map;
  }, [scenes]);

  const selected =
    shots.find((shot) => shot.id === selectedShotId) ?? shots[0] ?? null;

  const addShot = async () => {
    if (!projectDoc) return;
    try {
      const shot = projectDoc.addShot(episodeId, {
        sceneId: selected?.sceneId ?? scenes[0]?.id,
      });
      selectShot(shot.id);
      await persist();
    } catch {
      /* no scenes yet */
    }
  };

  const updateShot = async (patch: Partial<LoroShot>) => {
    if (!projectDoc || !selected) return;
    projectDoc.upsertShot(episodeId, { ...selected, ...patch });
    await persist();
  };

  const removeShot = async () => {
    if (!selected) return;
    await deleteShot(selected.id);
  };

  if (!projectDoc) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
        {dict.app.list.loading}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ProjectPanelToolbar
        title={dict.app.project.dimensions.storyboard}
        actions={
          <button
            type="button"
            onClick={() => void addShot()}
            disabled={scenes.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-50"
          >
            <Plus size={14} />
            {sb.add}
          </button>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        {scenes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{sb.needScenes}</p>
        ) : selected ? (
          <form className="mx-auto flex max-w-lg flex-col gap-4">
            <p className="text-xs text-muted-foreground">
              {sb.sceneLabel}: {sceneNameById.get(selected.sceneId) ?? sb.unassignedScene}
            </p>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{sb.shotNumber}</span>
              <input
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={selected.shotNumber ?? ""}
                onChange={(e) => void updateShot({ shotNumber: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{sb.size}</span>
              <select
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={selected.size ?? ""}
                onChange={(e) =>
                  void updateShot({
                    size: (e.target.value || undefined) as ShotSize | undefined,
                  })
                }
              >
                <option value="">{sb.empty}</option>
                {Object.values(SHOT_SIZE).map((value) => (
                  <option key={value} value={value}>
                    {sb.shotSize[value] ?? value}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{sb.movement}</span>
              <select
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={selected.movement ?? ""}
                onChange={(e) =>
                  void updateShot({
                    movement: (e.target.value || undefined) as
                      | ShotMovement
                      | undefined,
                  })
                }
              >
                <option value="">{sb.empty}</option>
                {Object.values(SHOT_MOVEMENT).map((value) => (
                  <option key={value} value={value}>
                    {sb.shotMovement[value] ?? value}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{sb.angle}</span>
              <input
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={selected.angle ?? ""}
                onChange={(e) => void updateShot({ angle: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{sb.lens}</span>
              <input
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={selected.lens ?? ""}
                onChange={(e) => void updateShot({ lens: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{sb.duration}</span>
              <input
                type="number"
                min={0}
                step={0.5}
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={selected.duration ?? ""}
                onChange={(e) =>
                  void updateShot({
                    duration: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{sb.description}</span>
              <textarea
                rows={4}
                className="rounded-lg border border-border bg-background px-3 py-2"
                value={selected.description ?? ""}
                onChange={(e) => void updateShot({ description: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{sb.imageUrl}</span>
              <input
                className="rounded-lg border border-border bg-background px-3 py-2"
                placeholder="https://"
                value={selected.storyboardImage ?? ""}
                onChange={(e) =>
                  void updateShot({ storyboardImage: e.target.value })
                }
              />
            </label>
            {selected.storyboardImage ? (
              <img
                src={selected.storyboardImage}
                alt=""
                className="max-h-48 w-full rounded-xl border border-border object-cover"
              />
            ) : null}
            <button
              type="button"
              onClick={() => void removeShot()}
              className="self-start text-sm text-destructive hover:underline"
            >
              {sb.delete}
            </button>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">{sb.empty}</p>
        )}
      </div>
    </div>
  );
}
