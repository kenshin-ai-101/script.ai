"use client";

import {
  formatStoryboardShotId,
  storyboardShotSummary,
} from "@/lib/storyboard-labels";
import { sceneStoryboardColumnTitle } from "@/lib/scene-board-labels";
import type { LoroShot } from "@/lib/laper-loro";
import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";

export type StoryboardTableRow = {
  shot: LoroShot;
  item: SceneBoardItem;
  shotIndex: number;
};

type StoryboardShotTableProps = {
  rows: StoryboardTableRow[];
  selectedShotId: string | null;
  columns: {
    shotId: string;
    scene: string;
    summary: string;
    size: string;
    movement: string;
    duration: string;
  };
  shotSizeLabels: Record<string, string>;
  shotMovementLabels: Record<string, string>;
  onSelectShot: (sceneId: string, shotId: string, nodeIndex: number) => void;
  sceneNodeIndex: (sceneId: string) => number;
};

export function StoryboardShotTable({
  rows,
  selectedShotId,
  columns,
  shotSizeLabels,
  shotMovementLabels,
  onSelectShot,
  sceneNodeIndex,
}: StoryboardShotTableProps) {
  return (
    <div className="min-h-0 flex-1 overflow-auto p-4">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted-foreground">
            <th className="px-3 py-2 font-medium">{columns.shotId}</th>
            <th className="px-3 py-2 font-medium">{columns.scene}</th>
            <th className="px-3 py-2 font-medium">{columns.summary}</th>
            <th className="px-3 py-2 font-medium">{columns.size}</th>
            <th className="px-3 py-2 font-medium">{columns.movement}</th>
            <th className="px-3 py-2 font-medium">{columns.duration}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ shot, item, shotIndex }) => (
            <tr
              key={shot.id}
              className={[
                "border-b border-border/60 transition-colors",
                selectedShotId === shot.id
                  ? "bg-muted/50"
                  : "hover:bg-muted/30",
              ].join(" ")}
            >
              <td className="px-3 py-2.5 tabular-nums">
                <button
                  type="button"
                  className="font-medium text-foreground hover:underline"
                  onClick={() =>
                    onSelectShot(
                      item.scene.id,
                      shot.id,
                      sceneNodeIndex(item.scene.id),
                    )
                  }
                >
                  {formatStoryboardShotId(item.index, shotIndex, shot)}
                </button>
              </td>
              <td className="px-3 py-2.5 text-muted-foreground">
                {sceneStoryboardColumnTitle(item.scene, item.index)}
              </td>
              <td className="px-3 py-2.5 text-foreground">
                {storyboardShotSummary(shot)}
              </td>
              <td className="px-3 py-2.5 text-muted-foreground">
                {shot.size
                  ? (shotSizeLabels[shot.size] ?? shot.size)
                  : "—"}
              </td>
              <td className="px-3 py-2.5 text-muted-foreground">
                {shot.movement
                  ? (shotMovementLabels[shot.movement] ?? shot.movement)
                  : "—"}
              </td>
              <td className="px-3 py-2.5 tabular-nums text-muted-foreground">
                {shot.duration != null ? shot.duration : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          —
        </p>
      ) : null}
    </div>
  );
}
