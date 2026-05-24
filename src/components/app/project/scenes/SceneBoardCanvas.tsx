"use client";

import { SceneBoardCard } from "@/components/app/project/scenes/SceneBoardCard";
import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";
import { sceneBoardConnectorPath } from "@/lib/scene-board-connectors";
import {
  sceneBoardCanvasSize,
  SCENE_CARD_WIDTH,
} from "@/lib/scene-board-layout";

const dotGridStyle = {
  backgroundColor: "#fbfcfc",
  backgroundImage:
    "radial-gradient(circle, rgba(126, 151, 140, 0.28) 1px, transparent 1px)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0",
} as const;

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
  sceneNodeIndex: (sceneId: string) => number;
};

export function SceneBoardCanvas({
  items,
  selectedSceneId,
  labels,
  onSelectScene,
  onEditScene,
  sceneNodeIndex,
}: SceneBoardCanvasProps) {
  const positions = items.map((i) => i.position);
  const { width, height } = sceneBoardCanvasSize(positions);

  return (
    <div className="relative min-h-0 flex-1 overflow-auto" style={dotGridStyle}>
      <div
        className="relative"
        style={{ width, height, minWidth: "100%", minHeight: "100%" }}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          width={width}
          height={height}
          aria-hidden
        >
          {items.slice(0, -1).map((item, i) => {
            const next = items[i + 1];
            if (!next) return null;
            return (
              <path
                key={`${item.scene.id}-${next.scene.id}`}
                d={sceneBoardConnectorPath(item.position, next.position)}
                fill="none"
                stroke="#aeb8b2"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.42}
              />
            );
          })}
        </svg>

        {items.map((item) => (
          <div
            key={item.scene.id}
            className="absolute z-[1]"
            style={{
              left: item.position.x,
              top: item.position.y,
              width: SCENE_CARD_WIDTH,
            }}
          >
            <SceneBoardCard
              item={item}
              selected={selectedSceneId === item.scene.id}
              noDescriptionLabel={labels.noDescription}
              generateScriptLabel={labels.generateScript}
              editLabel={labels.edit}
              videoGenLabel={labels.videoGen}
              peopleUnit={labels.peopleUnit}
              dialogueUnit={labels.dialogueUnit}
              onSelect={() =>
                onSelectScene(item.scene.id, sceneNodeIndex(item.scene.id))
              }
              onEdit={() => onEditScene(item.scene.id)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
