"use client";

import { useEffect, useMemo } from "react";

import { ProjectSceneListItem } from "@/components/app/project/ProjectSceneListItem";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import type { ProjectDimensionId } from "@/lib/project-dimensions";
import type { Descendant } from "slate";

type ProjectListPanelProps = {
  dimension: ProjectDimensionId;
};

function sceneNodeIndex(nodes: Descendant[] | null, sceneId: string) {
  if (!nodes) return -1;
  return nodes.findIndex(
    (n) =>
      "type" in n &&
      n.type === "scene_heading" &&
      (n as { sceneId?: string }).sceneId === sceneId,
  );
}

/** Production `Yn` — entity list body inside the project sidebar. */
export function ProjectListPanel({ dimension }: ProjectListPanelProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const hydrated = useHydrated();
  const {
    loading,
    projectDoc,
    episodeId,
    plateValue,
    selectedSceneId,
    selectScene,
    deleteScene,
    selectedShotId,
    selectShot,
  } = useProjectScript();

  const scenes = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listScenes(episodeId);
  }, [projectDoc, episodeId, plateValue]);

  const beats = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listBeats(episodeId);
  }, [projectDoc, episodeId, plateValue]);

  const characters = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listCharacters();
  }, [projectDoc, plateValue]);

  const locationsList = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listLocations();
  }, [projectDoc, plateValue]);

  const propsList = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listProps();
  }, [projectDoc, plateValue]);

  const shots = useMemo(() => {
    if (!projectDoc) return [];
    return projectDoc.listShots(episodeId);
  }, [projectDoc, episodeId, plateValue]);

  useEffect(() => {
    if (!hydrated) return;
    if (dimension !== "script" && dimension !== "scenes") return;
    if (scenes.length === 0) return;
    if (selectedSceneId) return;
    const first = scenes[0];
    const idx = sceneNodeIndex(plateValue, first.id);
    selectScene(idx >= 0 ? idx : 0, first.id);
  }, [dimension, scenes, selectedSceneId, plateValue, selectScene, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (dimension !== "storyboard") return;
    if (shots.length === 0) return;
    if (selectedShotId) return;
    selectShot(shots[0].id);
  }, [dimension, shots, selectedShotId, selectShot, hydrated]);

  const listPending = !hydrated || loading || !projectDoc;

  const locationNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const loc of locationsList) {
      map.set(loc.id, loc.name);
    }
    return map;
  }, [locationsList]);

  if (listPending) {
    return (
      <p className="px-2 py-4 text-xs text-muted-foreground">
        {dict.app.list.loading}
      </p>
    );
  }

  if (dimension === "script" || dimension === "scenes") {
    return (
      <div className="flex flex-col px-2 pb-2">
        <ul className="flex flex-col gap-1.5">
          {scenes.map((scene, index) => {
            const loc = scene.locationId
              ? locationNameById.get(scene.locationId)
              : undefined;
            const parsed = {
              locationType: scene.locationType ?? "INT",
              locationName: loc ?? scene.name,
              timeOfDay: scene.timeOfDay ?? "DAY",
            };
            return (
              <li key={scene.id}>
                <ProjectSceneListItem
                  index={index}
                  parsed={parsed}
                  selected={selectedSceneId === scene.id}
                  onClick={() => {
                    const idx = sceneNodeIndex(plateValue, scene.id);
                    selectScene(idx >= 0 ? idx : 0, scene.id);
                  }}
                  onDelete={() => void deleteScene(scene.id)}
                  deleteLabel={p.scenes.deleteAction}
                />
              </li>
            );
          })}
        </ul>
        {scenes.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">
            {p.emptyScenes}
          </p>
        ) : null}
      </div>
    );
  }

  if (dimension === "beats") {
    return (
      <div className="pl-4 pb-2">
        <EntityList
          items={beats.map((b) => b.name || p.beats.unnamed)}
          empty={p.beats.empty}
        />
      </div>
    );
  }

  if (dimension === "characters") {
    return (
      <div className="pl-4 pb-2">
        <EntityList
          items={characters.map((c) => c.name || p.characters.unnamed)}
          empty={p.characters.empty}
        />
      </div>
    );
  }

  if (dimension === "locations") {
    return (
      <div className="pl-4 pb-2">
        <EntityList
          items={locationsList.map((l) => l.name || p.locations.unnamed)}
          empty={p.locations.empty}
        />
      </div>
    );
  }

  if (dimension === "props") {
    return (
      <div className="pl-4 pb-2">
        <EntityList
          items={propsList.map((pr) => pr.name || p.props.unnamed)}
          empty={p.props.empty}
        />
      </div>
    );
  }

  if (dimension === "assets") {
    return (
      <p className="px-2 py-4 text-xs text-muted-foreground">
        {p.assets.listInSidebar}
      </p>
    );
  }

  if (dimension === "storyboard") {
    return (
      <div className="flex flex-col gap-1 pl-4 pb-2">
        <ul className="flex flex-col gap-1">
          {shots.map((shot) => {
            const sceneName =
              scenes.find((s) => s.id === shot.sceneId)?.name ??
              p.storyboard.unassignedScene;
            const label =
              shot.shotNumber != null && shot.shotNumber !== ""
                ? `${sceneName} · ${shot.shotNumber}`
                : sceneName;
            return (
              <li key={shot.id}>
                <button
                  type="button"
                  onClick={() => selectShot(shot.id)}
                  className={[
                    "w-full rounded-lg px-2.5 py-[5px] text-left text-base transition-colors",
                    selectedShotId === shot.id
                      ? "bg-sidebar-accent text-foreground"
                      : "text-muted-foreground hover:bg-sidebar-accent/80 hover:text-foreground",
                  ].join(" ")}
                >
                  {label}
                </button>
              </li>
            );
          })}
        </ul>
        {shots.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">
            {p.storyboard.empty}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <p className="px-2 py-4 text-xs text-muted-foreground">{p.moduleComingSoon}</p>
  );
}

function EntityList({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) {
    return <p className="px-2 py-4 text-xs text-muted-foreground">{empty}</p>;
  }
  return (
    <ul className="flex flex-col gap-1">
      {items.map((label, index) => (
        <li key={`${label}-${index}`}>
          <div className="w-full rounded-lg border border-border bg-background px-2.5 py-[5px] text-base text-foreground shadow-sm">
            {label}
          </div>
        </li>
      ))}
    </ul>
  );
}
