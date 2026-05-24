"use client";

import type { LoroBeat } from "@/lib/laper-loro";
import { beatColor } from "@/lib/beat-board-layout";
import { formatBeatTimeRange } from "@/lib/beat-board-labels";

type BeatOutlineViewProps = {
  beats: LoroBeat[];
  selectedBeatId: string | null;
  emptyLabel: string;
  onSelectBeat: (beatId: string) => void;
};

/** Outline tab — numbered beat list with timing and description. */
export function BeatOutlineView({
  beats,
  selectedBeatId,
  emptyLabel,
  onSelectBeat,
}: BeatOutlineViewProps) {
  if (beats.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-[#6b7370]">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
      <ol className="mx-auto flex max-w-3xl flex-col gap-3">
        {beats.map((beat, index) => {
          const selected = selectedBeatId === beat.id;
          return (
            <li key={beat.id}>
              <button
                type="button"
                onClick={() => onSelectBeat(beat.id)}
                className={[
                  "w-full rounded-xl border px-4 py-3 text-left transition-colors",
                  selected
                    ? "border-[#1f5a42]/35 bg-[#f4f8f6] ring-1 ring-[#1f5a42]/15"
                    : "border-[#e4e8e6] bg-[#fcfdfc] hover:border-[#cfd8d3]",
                ].join(" ")}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                    style={{ backgroundColor: beatColor(beat, index) }}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#171a19]">
                        {beat.name?.trim() || "—"}
                      </span>
                      <span className="text-[11px] tabular-nums text-[#89928e]">
                        {formatBeatTimeRange(
                          beat.startTime ?? 0,
                          beat.endTime ?? 0,
                        )}
                      </span>
                    </div>
                    {beat.description?.trim() ? (
                      <p className="mt-1 text-sm leading-relaxed text-[#6b7370]">
                        {beat.description}
                      </p>
                    ) : null}
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
