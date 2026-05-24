"use client";

import { useCallback, useEffect, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { ProjectBeatListItem } from "@/components/app/project/beats/ProjectBeatListItem";
import { ProjectSceneListItem } from "@/components/app/project/ProjectSceneListItem";
import { useProjectScript } from "@/components/app/project/project-script-context";
import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import type { ProjectDimensionId } from "@/lib/project-dimensions";
import {
  dimensionUsesSceneSelectedParam,
  replaceSceneSelectedInUrl,
} from "@/lib/scene-selected-url";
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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    loading,
    projectDoc,
    episodeId,
    plateValue,
    docRevision,
    selectedSceneId,
    selectScene,
    deleteScene,
  } = useProjectScript();

  const scenes = useMemo(() => {
    void plateValue;
    if (!projectDoc) return [];
    return projectDoc.listScenes(episodeId);
  }, [projectDoc, episodeId, plateValue]);
  const selectedSceneFromUrl = searchParams.get("selected");
  const urlSelectedScene =
    scenes.find((scene) => scene.id === selectedSceneFromUrl) ?? null;

  const replaceSelectedSceneUrl = useCallback(
    (sceneId: string) => {
      if (!dimensionUsesSceneSelectedParam(dimension)) return;
      replaceSceneSelectedInUrl(pathname, searchParams, sceneId);
    },
    [dimension, pathname, searchParams],
  );

  const beats = useMemo(() => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listBeats(episodeId);
  }, [projectDoc, episodeId, docRevision]);

  const characters = useMemo(() => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listCharacters();
  }, [projectDoc, docRevision]);

  const locationsList = useMemo(() => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listLocations();
  }, [projectDoc, docRevision]);

  const propsList = useMemo(() => {
    void docRevision;
    if (!projectDoc) return [];
    return projectDoc.listProps();
  }, [projectDoc, docRevision]);

  useEffect(() => {
    if (!hydrated) return;
    const usesSceneList =
      dimension === "script" ||
      dimension === "scenes" ||
      dimension === "storyboard";
    if (!usesSceneList) return;
    if (scenes.length === 0) return;
    if (dimensionUsesSceneSelectedParam(dimension) && urlSelectedScene) return;
    if (selectedSceneId) return;
    const first = scenes[0];
    const idx = sceneNodeIndex(plateValue, first.id);
    selectScene(idx >= 0 ? idx : 0, first.id);
    if (dimensionUsesSceneSelectedParam(dimension)) {
      replaceSelectedSceneUrl(first.id);
    }
  }, [
    dimension,
    scenes,
    selectedSceneId,
    plateValue,
    selectScene,
    hydrated,
    urlSelectedScene,
    replaceSelectedSceneUrl,
  ]);

  useEffect(() => {
    if (!hydrated || !dimensionUsesSceneSelectedParam(dimension)) return;
    if (!urlSelectedScene) return;
    if (selectedSceneId === urlSelectedScene.id) return;
    const idx = sceneNodeIndex(plateValue, urlSelectedScene.id);
    selectScene(idx >= 0 ? idx : 0, urlSelectedScene.id);
  }, [
    dimension,
    hydrated,
    plateValue,
    selectScene,
    selectedSceneId,
    urlSelectedScene,
  ]);

  useEffect(() => {
    if (!hydrated || !dimensionUsesSceneSelectedParam(dimension)) return;
    if (urlSelectedScene) return;
    if (!selectedSceneId) return;
    if (!scenes.some((scene) => scene.id === selectedSceneId)) return;
    replaceSelectedSceneUrl(selectedSceneId);
  }, [
    dimension,
    hydrated,
    replaceSelectedSceneUrl,
    scenes,
    selectedSceneId,
    urlSelectedScene,
  ]);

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

  if (
    dimension === "script" ||
    dimension === "scenes" ||
    dimension === "storyboard"
  ) {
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
                    replaceSelectedSceneUrl(scene.id);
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
    const selectedBeatId = hydrated ? searchParams.get("beat") : null;
    return (
      <div className="flex flex-col gap-1.5 px-2 pb-2">
        {beats.map((beat, index) => (
          <ProjectBeatListItem
            key={beat.id}
            beat={beat}
            index={index}
            selected={selectedBeatId === beat.id}
            unnamedLabel={p.beats.unnamed}
            dragLabel={p.beats.board.dragToReorder}
            onClick={() => {
              const next = new URLSearchParams(searchParams.toString());
              next.set("beat", beat.id);
              window.history.replaceState(
                null,
                "",
                `${pathname}?${next.toString()}`,
              );
            }}
          />
        ))}
        {beats.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">
            {p.beats.empty}
          </p>
        ) : null}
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
