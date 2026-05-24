"use client";

import { SlidersHorizontal } from "lucide-react";

import type { SceneBoardItem } from "@/components/app/project/scenes/use-scene-board-data";

type SceneTableViewProps = {
  items: SceneBoardItem[];
  selectedSceneId: string | null;
  columns: {
    index: string;
    title: string;
    cast: string;
    count: string;
    lines: string;
    display: string;
  };
  onSelect: (sceneId: string, nodeIndex: number) => void;
  sceneNodeIndex: (sceneId: string) => number;
};

function SortMark() {
  return (
    <span className="ml-1 inline-flex flex-col leading-none text-[#a5aaa7]" aria-hidden>
      <span className="-mb-1 text-[9px]">⌃</span>
      <span className="text-[9px]">⌄</span>
    </span>
  );
}

function CountBadge({ value }: { value: number }) {
  return (
    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#f5f7f6] px-2 text-[13px] font-medium tabular-nums text-[#171a19]">
      {value}
    </span>
  );
}

export function SceneTableView({
  items,
  selectedSceneId,
  columns,
  onSelect,
  sceneNodeIndex,
}: SceneTableViewProps) {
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

      <table className="w-full min-w-[720px] border-collapse text-[13px]">
        <thead>
          <tr className="h-12 border-b border-[#e1e7e4] text-left text-[13px] font-medium text-[#6f7773]">
            <th className="w-[120px] px-6 font-medium">
              <span className="inline-flex items-center">
                {columns.index}
                <SortMark />
              </span>
            </th>
            <th className="px-4 font-medium">
              <span className="inline-flex items-center">
                {columns.title}
                <SortMark />
              </span>
            </th>
            <th className="w-[220px] px-4 font-medium">{columns.cast}</th>
            <th className="w-[120px] px-4 font-medium">
              <span className="inline-flex items-center">
                {columns.count}
                <SortMark />
              </span>
            </th>
            <th className="w-[120px] px-6 font-medium">
              <span className="inline-flex items-center">
                {columns.lines}
                <SortMark />
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.scene.id}
              className={[
                "h-14 border-b border-[#edf0ee] transition-colors",
                selectedSceneId === item.scene.id
                  ? "bg-[#f5f8f6]"
                  : "hover:bg-[#f8faf9]",
              ].join(" ")}
            >
              <td className="px-6 py-3">
                <button
                  type="button"
                  className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#eaf1ed] px-2 text-[12px] font-semibold tabular-nums text-[#1a4a35]"
                  onClick={() =>
                    onSelect(item.scene.id, sceneNodeIndex(item.scene.id))
                  }
                >
                  {item.index + 1}
                </button>
              </td>
              <td className="px-4 py-3 font-semibold text-[#171a19]">
                <button
                  type="button"
                  className="text-left font-mono text-[13px] leading-none hover:underline"
                  onClick={() =>
                    onSelect(item.scene.id, sceneNodeIndex(item.scene.id))
                  }
                >
                  {item.metaLine}
                </button>
              </td>
              <td className="px-4 py-3">
                {item.characterBadges.length > 0 ? (
                  <div className="flex items-center">
                    {item.characterBadges.slice(0, 5).map((character) => (
                      <span
                        key={character.id}
                        className="-ml-1 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#fcfdfc] text-[11px] font-semibold text-white shadow-sm first:ml-0"
                        style={{ backgroundColor: character.color }}
                        title={character.name}
                      >
                        {character.initial}
                      </span>
                    ))}
                    {item.characterBadges.length > 5 ? (
                      <span className="-ml-1 inline-flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-[#fcfdfc] bg-[#edf0ee] px-1.5 text-[10px] font-semibold text-[#6f7773]">
                        +{item.characterBadges.length - 5}
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-[#8b928e]">-</span>
                )}
              </td>
              <td className="px-4 py-3">
                <CountBadge value={item.characterCount} />
              </td>
              <td className="px-6 py-3">
                <CountBadge value={item.dialogueCount || item.lineCount} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
