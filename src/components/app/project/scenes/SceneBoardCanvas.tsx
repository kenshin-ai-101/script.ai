"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { SceneBoardCard } from "@/components/app/project/scenes/SceneBoardCard";
import { TriangleConnectionLines } from "@/components/TriangleConnectionLines";
import { DotGridWorkspace } from "@/components/ui/DotGridWorkspace";
import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";
import {
  SCENE_BOARD_CONNECTOR_STYLE,
  sceneBoardConnectorBezier,
} from "@/lib/scene-board-connectors";
import {
  sceneBoardCanvasSize,
  SCENE_CARD_WIDTH,
} from "@/lib/scene-board-layout";
import {
  PROJECT_TIMELINE_DOT_GRID,
  PROJECT_TIMELINE_DOT_GRID_BG,
} from "@/lib/project-dot-grid";

const DRAG_THRESHOLD_PX = 5;

type DragState = {
  sceneId: string;
  pointerId: number;
  originX: number;
  originY: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  moved: boolean;
};

type SceneBoardCanvasProps = {
  items: SceneBoardItem[];
  selectedSceneId: string | null;
  labels: {
    noDescription: string;
    generateScript: string;
    edit: string;
    videoGen: string;
    peopleUnit: string;
    dialogueUnit: string;
  };
  onSelectScene: (sceneId: string, nodeIndex: number) => void;
  onEditScene: (sceneId: string) => void;
  onMoveScene: (sceneId: string, x: number, y: number) => void | Promise<void>;
  sceneNodeIndex: (sceneId: string) => number;
};

function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("button, a, input, textarea, select"));
}

export function SceneBoardCanvas({
  items,
  selectedSceneId,
  labels,
  onSelectScene,
  onEditScene,
  onMoveScene,
  sceneNodeIndex,
}: SceneBoardCanvasProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const handlersRef = useRef({ onMoveScene, onSelectScene, sceneNodeIndex });

  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);

  useEffect(() => {
    handlersRef.current = { onMoveScene, onSelectScene, sceneNodeIndex };
  }, [onMoveScene, onSelectScene, sceneNodeIndex]);

  const displayPositions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const item of items) {
      map.set(item.scene.id, item.position);
    }
    if (drag?.moved) {
      map.set(drag.sceneId, { x: drag.currentX, y: drag.currentY });
    }
    return map;
  }, [items, drag]);

  const positions = useMemo(
    () => items.map((item) => displayPositions.get(item.scene.id)!),
    [displayPositions, items],
  );

  const { width, height } = sceneBoardCanvasSize(positions);

  const flowEdges = useMemo(
    () =>
      items.slice(0, -1).flatMap((item, index) => {
        const next = items[index + 1];
        if (!next) return [];
        const from = displayPositions.get(item.scene.id);
        const to = displayPositions.get(next.scene.id);
        if (!from || !to) return [];
        const curve = sceneBoardConnectorBezier(from, to);
        return [
          {
            from: curve.from,
            to: curve.to,
            cp1: curve.cp1,
            cp2: curve.cp2,
          },
        ];
      }),
    [displayPositions, items],
  );

  const beginDrag = useCallback(
    (
      sceneId: string,
      startX: number,
      startY: number,
      event: ReactPointerEvent<HTMLDivElement>,
    ) => {
      if (isInteractiveTarget(event.target)) return;
      event.preventDefault();
      const state: DragState = {
        sceneId,
        pointerId: event.pointerId,
        originX: event.clientX,
        originY: event.clientY,
        startX,
        startY,
        currentX: startX,
        currentY: startY,
        moved: false,
      };
      dragRef.current = state;
      setDrag(state);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [],
  );

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== event.pointerId) return;

      const dx = event.clientX - active.originX;
      const dy = event.clientY - active.originY;
      const dist = Math.hypot(dx, dy);
      const moved = active.moved || dist >= DRAG_THRESHOLD_PX;
      if (!moved) return;

      const next: DragState = {
        ...active,
        moved: true,
        currentX: active.startX + dx,
        currentY: active.startY + dy,
      };
      dragRef.current = next;
      setDrag(next);
    };

    const onUp = (event: PointerEvent) => {
      const active = dragRef.current;
      if (!active || active.pointerId !== event.pointerId) return;

      const { onMoveScene: move, onSelectScene: select, sceneNodeIndex: indexOf } =
        handlersRef.current;

      if (active.moved) {
        void move(
          active.sceneId,
          Math.round(active.currentX),
          Math.round(active.currentY),
        );
      } else {
        select(active.sceneId, indexOf(active.sceneId));
      }

      dragRef.current = null;
      setDrag(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <DotGridWorkspace
      className="relative min-h-0 flex-1 overflow-hidden"
      backgroundColor={PROJECT_TIMELINE_DOT_GRID_BG}
      grid={PROJECT_TIMELINE_DOT_GRID}
    >
      <div
        className="relative"
        style={{ width, height, minWidth: "100%", minHeight: "100%" }}
      >
        {width > 0 && height > 0 && flowEdges.length > 0 ? (
          <TriangleConnectionLines
            containerWidth={width}
            containerHeight={height}
            pointEdges={flowEdges}
            flowLines
            strokeStyle={SCENE_BOARD_CONNECTOR_STYLE.stroke}
            lineWidth={SCENE_BOARD_CONNECTOR_STYLE.strokeWidth}
          />
        ) : null}

        {items.map((item) => {
          const position = displayPositions.get(item.scene.id)!;
          const dragging =
            drag?.sceneId === item.scene.id && drag.moved;

          return (
            <div
              key={item.scene.id}
              data-scene-board-id={item.scene.id}
              className={[
                "absolute z-[1] touch-none select-none",
                dragging ? "z-[2] cursor-grabbing" : "cursor-grab",
              ].join(" ")}
              style={{
                left: position.x,
                top: position.y,
                width: SCENE_CARD_WIDTH,
              }}
              onPointerDown={(event) =>
                beginDrag(item.scene.id, position.x, position.y, event)
              }
            >
              <SceneBoardCard
                item={item}
                selected={selectedSceneId === item.scene.id}
                dragging={dragging}
                noDescriptionLabel={labels.noDescription}
                generateScriptLabel={labels.generateScript}
                editLabel={labels.edit}
                videoGenLabel={labels.videoGen}
                peopleUnit={labels.peopleUnit}
                dialogueUnit={labels.dialogueUnit}
                onEdit={() => onEditScene(item.scene.id)}
              />
            </div>
          );
        })}
      </div>
    </DotGridWorkspace>
  );
}
