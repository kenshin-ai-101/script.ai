"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { LocationCard } from "@/components/app/project/locations/LocationCard";
import { LocationGroupCard } from "@/components/app/project/locations/LocationGroupCard";
import { DotGridWorkspace } from "@/components/ui/DotGridWorkspace";
import {
  loadCanvasViewport,
  saveCanvasViewport,
  useCanvasPanZoom,
} from "@/hooks/use-canvas-pan-zoom";
import {
  LOCATION_CARD_WIDTH,
  LOCATION_GROUP_WIDTH,
  locationBoardCanvasSize,
  locationBoardPosition,
  locationGroupBoardPosition,
  locationGroupLinkPath,
} from "@/lib/location-board-layout";
import type { LoroLocation, LoroLocationGroup } from "@/lib/laper-loro";
import { PROJECT_CANVAS_DOT_GRID_BG } from "@/lib/project-dot-grid";

type DragTarget =
  | { kind: "location"; id: string }
  | { kind: "group"; id: string };

type DragState = {
  target: DragTarget;
  pointerId: number;
  originX: number;
  originY: number;
  startX: number;
  startY: number;
};

type LocationBoardCanvasProps = {
  projectId: string;
  locations: LoroLocation[];
  locationGroups: LoroLocationGroup[];
  selectedLocationId: string | null;
  selectedGroupId: string | null;
  sceneCounts: Record<string, number>;
  labels: {
    unnamedLocation: string;
    unnamedGroup: string;
    emptyDescription: string;
    scoutingAddInfo: string;
    scoutingGenerating: string;
    generate: string;
    edit: string;
    sceneUnit: string;
    characterUnit: string;
    groupMemberUnit: string;
  };
  isGenerating: (locationId: string) => boolean;
  onSelectLocation: (id: string) => void;
  onEditLocation: (id: string) => void;
  onGenerateLocation: (location: LoroLocation) => void;
  onSelectGroup: (id: string) => void;
  onEditGroup: (id: string) => void;
  onMoveLocation: (id: string, x: number, y: number) => void | Promise<void>;
  onMoveGroup: (id: string, x: number, y: number) => void | Promise<void>;
};

function viewportKey(projectId: string) {
  return `laper:location-board-viewport:${projectId}`;
}

export function LocationBoardCanvas({
  projectId,
  locations,
  locationGroups,
  selectedLocationId,
  selectedGroupId,
  sceneCounts,
  labels,
  isGenerating,
  onSelectLocation,
  onEditLocation,
  onGenerateLocation,
  onSelectGroup,
  onEditGroup,
  onMoveLocation,
  onMoveGroup,
}: LocationBoardCanvasProps) {
  const initialViewport = useMemo(
    () => loadCanvasViewport(viewportKey(projectId)) ?? undefined,
    [projectId],
  );
  const { containerRef, layerRef, transform } = useCanvasPanZoom(initialViewport);
  const dragRef = useRef<DragState | null>(null);
  const transformRef = useRef(transform);

  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);

  useEffect(() => {
    saveCanvasViewport(viewportKey(projectId), transform);
  }, [projectId, transform]);

  const locationPositions = useMemo(
    () =>
      locations.map((location, index) => ({
        location,
        position: locationBoardPosition(location, index),
      })),
    [locations],
  );

  const groupPositions = useMemo(
    () =>
      locationGroups.map((group, index) => ({
        group,
        position: locationGroupBoardPosition(group, index),
      })),
    [locationGroups],
  );

  const memberCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const group of locationGroups) counts[group.id] = 0;
    for (const location of locations) {
      if (location.groupId) {
        counts[location.groupId] = (counts[location.groupId] ?? 0) + 1;
      }
    }
    return counts;
  }, [locationGroups, locations]);

  const { width, height } = useMemo(
    () =>
      locationBoardCanvasSize(
        locationPositions.map((item) => item.position),
        groupPositions.map((item) => item.position),
      ),
    [groupPositions, locationPositions],
  );

  const beginDrag = useCallback(
    (
      target: DragTarget,
      event: ReactPointerEvent,
      startX: number,
      startY: number,
    ) => {
      event.stopPropagation();
      dragRef.current = {
        target,
        pointerId: event.pointerId,
        originX: event.clientX,
        originY: event.clientY,
        startX,
        startY,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [],
  );

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== event.pointerId) return;
      const scale = transformRef.current.k;
      const dx = (event.clientX - active.originX) / scale;
      const dy = (event.clientY - active.originY) / scale;
      const x = active.startX + dx;
      const y = active.startY + dy;
      const layer = layerRef.current;
      if (!layer) return;
      const node = layer.querySelector(
        `[data-node-id="${active.target.kind}:${active.target.id}"]`,
      ) as HTMLElement | null;
      if (node) {
        node.style.left = `${x}px`;
        node.style.top = `${y}px`;
      }
    };

    const onUp = (event: PointerEvent) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== event.pointerId) return;
      const scale = transformRef.current.k;
      const dx = (event.clientX - active.originX) / scale;
      const dy = (event.clientY - active.originY) / scale;
      const x = Math.round(active.startX + dx);
      const y = Math.round(active.startY + dy);
      if (active.target.kind === "location") {
        void onMoveLocation(active.target.id, x, y);
      } else {
        void onMoveGroup(active.target.id, x, y);
      }
      dragRef.current = null;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [layerRef, onMoveGroup, onMoveLocation]);

  const links = useMemo(() => {
    return locationPositions.flatMap(({ location, position }) => {
      if (!location.groupId) return [];
      const groupPos = groupPositions.find(
        (item) => item.group.id === location.groupId,
      );
      if (!groupPos) return [];
      return [
        {
          id: `${location.id}-${location.groupId}`,
          d: locationGroupLinkPath(position, groupPos.position),
        },
      ];
    });
  }, [groupPositions, locationPositions]);

  return (
    <DotGridWorkspace
      className="relative h-full min-h-0 w-full overflow-hidden"
      backgroundColor={PROJECT_CANVAS_DOT_GRID_BG}
      zoom={transform.k}
      scroll={false}
      contentClassName="touch-none"
    >
      <div ref={containerRef} className="absolute inset-0">
        <div
          ref={layerRef}
          className="absolute left-0 top-0"
          style={{
            width,
            height,
            minWidth: width,
            minHeight: height,
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
            transformOrigin: "0 0",
          }}
        >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          width={width}
          height={height}
          aria-hidden
        >
          {links.map((link) => (
            <path
              key={link.id}
              d={link.d}
              fill="none"
              stroke="#aeb8b2"
              strokeWidth={2}
              strokeDasharray="6 6"
              opacity={0.55}
            />
          ))}
        </svg>

        {groupPositions.map(({ group, position }) => (
          <div
            key={group.id}
            data-node-id={`group:${group.id}`}
            data-canvas-node="true"
            className="absolute z-[2]"
            style={{
              left: position.x,
              top: position.y,
              width: LOCATION_GROUP_WIDTH,
            }}
          >
            <LocationGroupCard
              group={group}
              selected={selectedGroupId === group.id}
              memberCount={memberCounts[group.id] ?? 0}
              unnamedLabel={labels.unnamedGroup}
              memberUnitLabel={labels.groupMemberUnit}
              editLabel={labels.edit}
              onSelect={() => onSelectGroup(group.id)}
              onEdit={() => onEditGroup(group.id)}
              onPointerDown={(event) =>
                beginDrag(
                  { kind: "group", id: group.id },
                  event,
                  position.x,
                  position.y,
                )
              }
            />
          </div>
        ))}

        {locationPositions.map(({ location, position }) => (
          <div
            key={location.id}
            data-node-id={`location:${location.id}`}
            data-canvas-node="true"
            className="absolute z-[3] cursor-grab active:cursor-grabbing"
            style={{
              left: position.x,
              top: position.y,
              width: LOCATION_CARD_WIDTH,
            }}
            onPointerDown={(event) =>
              beginDrag(
                { kind: "location", id: location.id },
                event,
                position.x,
                position.y,
              )
            }
          >
            <LocationCard
              location={location}
              selected={selectedLocationId === location.id}
              sceneCount={sceneCounts[location.id] ?? 0}
              unnamedLabel={labels.unnamedLocation}
              emptyDescriptionLabel={labels.emptyDescription}
              scoutingAddInfoLabel={labels.scoutingAddInfo}
              scoutingGeneratingLabel={labels.scoutingGenerating}
              generateLabel={labels.generate}
              editLabel={labels.edit}
              sceneUnitLabel={labels.sceneUnit}
              characterUnitLabel={labels.characterUnit}
              isGenerating={isGenerating(location.id)}
              onSelect={() => onSelectLocation(location.id)}
              onEdit={() => onEditLocation(location.id)}
              onGenerate={() => onGenerateLocation(location)}
            />
          </div>
        ))}
        </div>
      </div>
    </DotGridWorkspace>
  );
}
