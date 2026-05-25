"use client";

import { useCallback, useState } from "react";
import {
  Captions,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  SlidersHorizontal,
} from "lucide-react";

import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";
import { ShotFramePreview } from "@/components/app/project/storyboard/ShotFramePreview";
import { sceneStoryboardColumnTitle } from "@/lib/scene-board-labels";
import type { LoroShot } from "@/lib/laper-loro";
import { formatStoryboardShotId } from "@/lib/storyboard-labels";

export type StoryboardTableSection = {
  item: SceneBoardItem;
  shots: LoroShot[];
};

type StoryboardShotTableProps = {
  sections: StoryboardTableSection[];
  selectedShotId: string | null;
  columns: {
    thumbnail: string;
    shotNumber: string;
    size: string;
    angle: string;
    movement: string;
    lens: string;
    duration: string;
    description: string;
    display: string;
  };
  labels: {
    emptyScene: string;
    durationUnit: string;
    expandScene: string;
    collapseScene: string;
  };
  shotSizeLabels: Record<string, string>;
  shotAngleLabels: Record<string, string>;
  shotMovementLabels: Record<string, string>;
  onSelectShot: (sceneId: string, shotId: string, nodeIndex: number) => void;
  sceneNodeIndex: (sceneId: string) => number;
};

function EmptyCell() {
  return <span className="text-[#8b928e]">-</span>;
}


/** Production storyboard sheet — shots grouped by scene, collapsible sections. */
export function StoryboardShotTable({
  sections,
  selectedShotId,
  columns,
  labels,
  shotSizeLabels,
  shotAngleLabels,
  shotMovementLabels,
  onSelectShot,
  sceneNodeIndex,
}: StoryboardShotTableProps) {
  const [collapsedSceneIds, setCollapsedSceneIds] = useState<Set<string>>(
    () => new Set(),
  );

  const toggleSection = useCallback((sceneId: string) => {
    setCollapsedSceneIds((prev) => {
      const next = new Set(prev);
      if (next.has(sceneId)) next.delete(sceneId);
      else next.add(sceneId);
      return next;
    });
  }, []);

  const totalShots = sections.reduce(
    (count, section) => count + section.shots.length,
    0,
  );

  return (
    <div className="min-h-0 flex-1 overflow-auto bg-[#fcfdfc]">
      <div className="flex h-12 items-center justify-end border-b border-[#e1e7e4] px-5">
        <button
          type="button"
          className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#dfe5e2] bg-[#fcfdfc] px-3 text-[12px] font-medium text-[#171a19] shadow-sm transition-colors hover:bg-[#f5f7f6]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} />
          {columns.display}
        </button>
      </div>

      <table className="w-full min-w-[1080px] border-collapse text-[13px]">
        <thead>
          <tr className="h-12 border-b border-[#e1e7e4] text-left text-[13px] font-medium text-[#6f7773]">
            <th className="w-[140px] px-6 font-medium">{columns.thumbnail}</th>
            <th className="w-[96px] px-4 font-medium">{columns.shotNumber}</th>
            <th className="w-[120px] px-4 font-medium">{columns.size}</th>
            <th className="w-[120px] px-4 font-medium">{columns.angle}</th>
            <th className="w-[120px] px-4 font-medium">{columns.movement}</th>
            <th className="w-[88px] px-4 font-medium">{columns.lens}</th>
            <th className="w-[88px] px-4 font-medium">{columns.duration}</th>
            <th className="px-6 font-medium">{columns.description}</th>
          </tr>
        </thead>
        <tbody>
          {sections.map(({ item, shots }) => {
            const sceneTitle = sceneStoryboardColumnTitle(
              item.scene,
              item.index,
            );
            const nodeIndex = sceneNodeIndex(item.scene.id);
            const collapsed = collapsedSceneIds.has(item.scene.id);

            return (
              <SectionRows
                key={item.scene.id}
                sceneTitle={sceneTitle}
                shotCount={shots.length}
                shots={shots}
                sceneIndex={item.index}
                sceneId={item.scene.id}
                nodeIndex={nodeIndex}
                collapsed={collapsed}
                selectedShotId={selectedShotId}
                emptySceneLabel={labels.emptyScene}
                durationUnit={labels.durationUnit}
                expandLabel={labels.expandScene}
                collapseLabel={labels.collapseScene}
                shotSizeLabels={shotSizeLabels}
                shotAngleLabels={shotAngleLabels}
                shotMovementLabels={shotMovementLabels}
                onToggle={() => toggleSection(item.scene.id)}
                onSelectShot={onSelectShot}
              />
            );
          })}
        </tbody>
      </table>

      {totalShots === 0 ? (
        <p className="py-10 text-center text-sm text-[#8b928e]">
          {labels.emptyScene}
        </p>
      ) : null}
    </div>
  );
}

function SectionRows({
  sceneTitle,
  shotCount,
  shots,
  sceneIndex,
  sceneId,
  nodeIndex,
  collapsed,
  selectedShotId,
  emptySceneLabel,
  durationUnit,
  expandLabel,
  collapseLabel,
  shotSizeLabels,
  shotAngleLabels,
  shotMovementLabels,
  onToggle,
  onSelectShot,
}: {
  sceneTitle: string;
  shotCount: number;
  shots: LoroShot[];
  sceneIndex: number;
  sceneId: string;
  nodeIndex: number;
  collapsed: boolean;
  selectedShotId: string | null;
  emptySceneLabel: string;
  durationUnit: string;
  expandLabel: string;
  collapseLabel: string;
  shotSizeLabels: Record<string, string>;
  shotAngleLabels: Record<string, string>;
  shotMovementLabels: Record<string, string>;
  onToggle: () => void;
  onSelectShot: (sceneId: string, shotId: string, nodeIndex: number) => void;
}) {
  const toggleLabel = collapsed ? expandLabel : collapseLabel;

  return (
    <>
      <tr className="border-b border-[#e1e7e4] bg-[#f5f7f6]">
        <td colSpan={8} className="px-4 py-2.5">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={toggleLabel}
            className="flex w-full min-w-0 items-center gap-2 text-left"
          >
            {collapsed ? (
              <ChevronRight
                className="h-4 w-4 shrink-0 text-[#6f7773]"
                strokeWidth={2}
                aria-hidden
              />
            ) : (
              <ChevronDown
                className="h-4 w-4 shrink-0 text-[#6f7773]"
                strokeWidth={2}
                aria-hidden
              />
            )}
            <Captions
              className="h-4 w-4 shrink-0 text-[#6f7773]"
              strokeWidth={2}
              aria-hidden
            />
            <span
              className="min-w-0 truncate font-mono text-[13px] font-semibold tracking-wide text-[#171a19]"
              title={sceneTitle}
            >
              {sceneTitle}
            </span>
            <span className="shrink-0 text-xs tabular-nums text-[#8b928e]">
              · {shotCount}
            </span>
          </button>
        </td>
      </tr>

      {!collapsed && shots.length === 0 ? (
        <tr className="border-b border-[#eef1ef]">
          <td colSpan={8} className="px-6 py-4 text-[#8b928e]">
            <div className="flex items-center gap-2">
              <Clapperboard className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {emptySceneLabel}
            </div>
          </td>
        </tr>
      ) : null}

      {!collapsed
        ? shots.map((shot, shotIndex) => {
            const selected = selectedShotId === shot.id;
            const shotLabel = formatStoryboardShotId(sceneIndex, shotIndex);
            const size = shot.size?.trim();
            const angle = shot.angle?.trim();
            const movement = shot.movement?.trim();
            const lens = shot.lens?.trim();
            const description = shot.description?.trim();

            return (
              <tr
                key={shot.id}
                className={[
                  "cursor-pointer border-b border-[#eef1ef] transition-colors",
                  selected ? "bg-[#f3f7f5]" : "hover:bg-[#f8faf9]",
                ].join(" ")}
                onClick={() => onSelectShot(sceneId, shot.id, nodeIndex)}
              >
                <td className="px-6 py-3 align-middle">
                  <ShotFramePreview shot={shot} shotLabel={shotLabel} />
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex h-6 items-center rounded-md bg-[#eaf1ed] px-2 font-mono text-[12px] font-semibold tabular-nums text-[#1a4a35]">
                    {shotLabel}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#171a19]">
                  {size ? (shotSizeLabels[size] ?? size) : <EmptyCell />}
                </td>
                <td className="px-4 py-3 text-[#5c6561]">
                  {angle ? (shotAngleLabels[angle] ?? angle) : <EmptyCell />}
                </td>
                <td className="px-4 py-3 text-[#5c6561]">
                  {movement ? (
                    shotMovementLabels[movement] ?? movement
                  ) : (
                    <EmptyCell />
                  )}
                </td>
                <td className="px-4 py-3 tabular-nums text-[#5c6561]">
                  {lens ? `${lens}mm` : <EmptyCell />}
                </td>
                <td className="px-4 py-3 tabular-nums text-[#5c6561]">
                  {shot.duration != null ? (
                    `${shot.duration}${durationUnit}`
                  ) : (
                    <EmptyCell />
                  )}
                </td>
                <td className="max-w-[360px] truncate px-6 py-3 text-[#171a19]">
                  {description || <EmptyCell />}
                </td>
              </tr>
            );
          })
        : null}
    </>
  );
}
