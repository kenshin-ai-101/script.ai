"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import type { LoroBeat } from "@/lib/laper-loro";
import {
  currentBeatTimelineDurationMinutes,
  replanBeatOrderTiming,
} from "@/lib/beat-timing";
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
    persist,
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
    return (
      <BeatsSidebarList
        beats={beats}
        hydrated={hydrated}
        pathname={pathname}
        searchParams={searchParams}
        projectDoc={projectDoc}
        episodeId={episodeId}
        persist={persist}
        unnamedLabel={p.beats.unnamed}
        dragLabel={p.beats.board.dragToReorder}
        emptyLabel={p.beats.empty}
      />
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

function BeatsSidebarList({
  beats,
  hydrated,
  pathname,
  searchParams,
  projectDoc,
  episodeId,
  persist,
  unnamedLabel,
  dragLabel,
  emptyLabel,
}: {
  beats: LoroBeat[];
  hydrated: boolean;
  pathname: string;
  searchParams: ReturnType<typeof useSearchParams>;
  projectDoc: NonNullable<ReturnType<typeof useProjectScript>["projectDoc"]>;
  episodeId: string;
  persist: () => Promise<void>;
  unnamedLabel: string;
  dragLabel: string;
  emptyLabel: string;
}) {
  const selectedBeatId = hydrated ? searchParams.get("beat") : null;
  const [orderIds, setOrderIds] = useState<string[]>(() => beats.map((b) => b.id));
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const orderRef = useRef(orderIds);

  useEffect(() => {
    const ids = beats.map((beat) => beat.id);
    setOrderIds(ids);
    orderRef.current = ids;
  }, [beats]);

  const orderedBeats = useMemo(() => {
    const byId = new Map(beats.map((beat) => [beat.id, beat]));
    return orderIds
      .map((id) => byId.get(id))
      .filter((beat): beat is LoroBeat => !!beat);
  }, [beats, orderIds]);

  const moveBeatInOrder = useCallback((activeId: string, overId: string) => {
    setOrderIds((prev) => {
      const from = prev.indexOf(activeId);
      const to = prev.indexOf(overId);
      if (from < 0 || to < 0 || from === to) return prev;
      const next = [...prev];
      next.splice(from, 1);
      next.splice(to, 0, activeId);
      orderRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => {
    if (!draggingId) return;

    const onPointerMove = (event: PointerEvent) => {
      const el = document.elementFromPoint(event.clientX, event.clientY);
      const row = el?.closest("[data-beat-row-id]");
      const overId = row?.getAttribute("data-beat-row-id");
      if (overId && overId !== draggingId) {
        moveBeatInOrder(draggingId, overId);
      }
    };

    const finish = async () => {
      const ids = orderRef.current;
      setDraggingId(null);
      const current = beats.map((beat) => beat.id);
      if (ids.join("|") === current.join("|")) return;
      const maxEnd = currentBeatTimelineDurationMinutes(beats);
      const replanned = replanBeatOrderTiming(beats, ids, maxEnd);
      projectDoc.setBeatsOrder(episodeId, ids);
      for (const beat of replanned) {
        projectDoc.upsertBeat(episodeId, beat);
      }
      await persist();
    };

    const onPointerUp = () => {
      void finish();
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [beats, draggingId, episodeId, moveBeatInOrder, persist, projectDoc]);

  const selectBeat = (beatId: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("beat", beatId);
    window.history.replaceState(null, "", `${pathname}?${next.toString()}`);
  };

  return (
    <div className="flex flex-col gap-1.5 px-2 pb-2">
      {orderedBeats.map((beat, index) => (
        <ProjectBeatListItem
          key={beat.id}
          beat={beat}
          index={index}
          selected={selectedBeatId === beat.id}
          dragging={draggingId === beat.id}
          unnamedLabel={unnamedLabel}
          dragLabel={dragLabel}
          onClick={() => selectBeat(beat.id)}
          onGripPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setDraggingId(beat.id);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
        />
      ))}
      {beats.length === 0 ? (
        <p className="px-2 py-4 text-xs text-muted-foreground">{emptyLabel}</p>
      ) : null}
    </div>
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
