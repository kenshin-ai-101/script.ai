"use client";

import { useEffect, useRef } from "react";

import {
  StoryboardSceneColumn,
  STORYBOARD_COLUMN_WIDTH,
} from "@/components/app/project/storyboard/StoryboardSceneColumn";
import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";
import type { LoroShot } from "@/lib/laper-loro";

const COLUMN_GAP = 16;

type StoryboardBoardProps = {
  items: SceneBoardItem[];
  shotsBySceneId: Map<string, LoroShot[]>;
  selectedSceneId: string | null;
  selectedShotId: string | null;
  addingSceneId?: string | null;
  labels: {
    autoStoryboard: string;
    addShot: string;
    viewSceneScript: string;
  };
  onSelectScene: (sceneId: string, nodeIndex: number) => void;
  onSelectShot: (sceneId: string, shotId: string) => void;
  onAddShot: (sceneId: string) => void;
  onViewSceneScript: (sceneId: string) => void;
  onAutoStoryboard: (sceneId: string) => void;
  sceneNodeIndex: (sceneId: string) => number;
};

export function StoryboardBoard({
  items,
  shotsBySceneId,
  selectedSceneId,
  selectedShotId,
  addingSceneId,
  labels,
  onSelectScene,
  onSelectShot,
  onAddShot,
  onViewSceneScript,
  onAutoStoryboard,
  sceneNodeIndex,
}: StoryboardBoardProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const columnRefs = useRef(new Map<string, HTMLDivElement>());

  useEffect(() => {
    if (!selectedSceneId) return;
    const el = columnRefs.current.get(selectedSceneId);
    el?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [selectedSceneId]);

  const trackWidth =
    items.length * (STORYBOARD_COLUMN_WIDTH + COLUMN_GAP) + COLUMN_GAP * 2;

  return (
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden"
    >
      <div
        className="flex h-full min-w-max gap-4 p-4"
        style={{ minWidth: trackWidth }}
      >
        {items.map((item) => {
          const sceneShots = shotsBySceneId.get(item.scene.id) ?? [];
          return (
            <StoryboardSceneColumn
              key={item.scene.id}
              ref={(node) => {
                if (node) columnRefs.current.set(item.scene.id, node);
                else columnRefs.current.delete(item.scene.id);
              }}
              item={item}
              shots={sceneShots}
              selectedSceneId={selectedSceneId}
              selectedShotId={selectedShotId}
              isAddingShot={addingSceneId === item.scene.id}
              labels={labels}
              onSelectScene={() =>
                onSelectScene(item.scene.id, sceneNodeIndex(item.scene.id))
              }
              onSelectShot={(shotId) => onSelectShot(item.scene.id, shotId)}
              onAddShot={() => onAddShot(item.scene.id)}
              onViewSceneScript={() => onViewSceneScript(item.scene.id)}
              onAutoStoryboard={() => onAutoStoryboard(item.scene.id)}
            />
          );
        })}
      </div>
    </div>
  );
}
