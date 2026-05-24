"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  BEAT_ARRANGEMENT_STRIP_HEIGHT,
  BEAT_CANVAS_MIN_HEIGHT,
  BEAT_TIMELINE_PADDING,
  BEAT_TIMELINE_PX_PER_MIN,
  beatCardLeft,
  beatColor,
  beatDurationMinutes,
  beatTimelineEndMinutes,
  beatTimelineWidth,
  snapBeatTimelineMinutes,
} from "@/lib/beat-board-layout";
import { BeatTimelineCard } from "@/components/app/project/beats/BeatTimelineCard";
import { BeatTimelineRuler } from "@/components/app/project/beats/BeatTimelineRuler";
import type { LoroBeat } from "@/lib/laper-loro";

const dotGridStyle = {
  backgroundColor: "#fbfcfc",
  backgroundImage:
    "radial-gradient(circle, rgba(126, 151, 140, 0.28) 1px, transparent 1px)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0",
} as const;

type DragState = {
  beatId: string;
  pointerId: number;
  originStart: number;
  originClientX: number;
  duration: number;
  currentStart: number;
};

type BeatBoardCanvasProps = {
  beats: LoroBeat[];
  selectedBeatId: string | null;
  editLabel: string;
  onSelectBeat: (beatId: string) => void;
  onEditBeat: (beatId: string) => void;
  onMoveBeat: (beatId: string, startTime: number, endTime: number) => void;
};

function beatWithStart(beat: LoroBeat, startTime: number): LoroBeat {
  const duration = beatDurationMinutes(beat);
  return {
    ...beat,
    startTime,
    endTime: startTime + duration,
  };
}

/** Production beats workspace — timeline ruler + draggable arrangement strip. */
export function BeatBoardCanvas({
  beats,
  selectedBeatId,
  editLabel,
  onSelectBeat,
  onEditBeat,
  onMoveBeat,
}: BeatBoardCanvasProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const displayBeats = useMemo(() => {
    if (!drag) return beats;
    return beats.map((beat) =>
      beat.id === drag.beatId ? beatWithStart(beat, drag.currentStart) : beat,
    );
  }, [beats, drag]);

  const totalMinutes = beatTimelineEndMinutes(displayBeats);
  const trackWidth = beatTimelineWidth(totalMinutes);

  const finishDrag = useCallback(
    (state: DragState) => {
      const startTime = snapBeatTimelineMinutes(state.currentStart);
      const endTime = startTime + state.duration;
      onMoveBeat(state.beatId, startTime, endTime);
    },
    [onMoveBeat],
  );

  useEffect(() => {
    if (!drag) return;

    const onMove = (event: PointerEvent) => {
      const active = dragRef.current;
      if (!active || event.pointerId !== active.pointerId) return;
      const deltaMinutes =
        (event.clientX - active.originClientX) / BEAT_TIMELINE_PX_PER_MIN;
      const nextStart = snapBeatTimelineMinutes(active.originStart + deltaMinutes);
      const next: DragState = { ...active, currentStart: nextStart };
      dragRef.current = next;
      setDrag(next);
    };

    const onUp = (event: PointerEvent) => {
      const active = dragRef.current;
      if (!active || event.pointerId !== active.pointerId) return;
      finishDrag(active);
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
  }, [drag, finishDrag]);

  const startDrag = (beat: LoroBeat, event: React.PointerEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const duration = beatDurationMinutes(beat);
    const next: DragState = {
      beatId: beat.id,
      pointerId: event.pointerId,
      originStart: beat.startTime ?? 0,
      originClientX: event.clientX,
      duration,
      currentStart: beat.startTime ?? 0,
    };
    dragRef.current = next;
    setDrag(next);
    onSelectBeat(beat.id);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 overflow-x-auto border-b border-[#e1e7e4]/80 bg-[#fcfdfc]">
        <div style={{ width: trackWidth, minWidth: "100%" }}>
          <BeatTimelineRuler totalMinutes={totalMinutes} />
          <div
            className="relative px-0"
            style={{ height: BEAT_ARRANGEMENT_STRIP_HEIGHT }}
          >
            {displayBeats.map((beat, index) => {
              const dragging = drag?.beatId === beat.id;
              return (
                <div
                  key={beat.id}
                  className={[
                    "absolute bottom-3 top-3 touch-none",
                    dragging ? "z-20 cursor-grabbing" : "cursor-grab",
                  ].join(" ")}
                  style={{ left: beatCardLeft(beat) }}
                  onPointerDown={(event) => startDrag(beats[index]!, event)}
                >
                  <BeatTimelineCard
                    beat={beat}
                    index={index}
                    selected={selectedBeatId === beat.id}
                    dragging={dragging}
                    editLabel={editLabel}
                    onSelect={() => onSelectBeat(beat.id)}
                    onEdit={() => onEditBeat(beat.id)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div
        className="relative min-h-0 flex-1 overflow-auto"
        style={{ ...dotGridStyle, minHeight: BEAT_CANVAS_MIN_HEIGHT }}
      >
        <div style={{ width: trackWidth, minWidth: "100%" }}>
          <BeatTimelineRuler totalMinutes={totalMinutes} className="bg-[#fcfdfc]/90" />
          <div
            className="relative"
            style={{
              minHeight: BEAT_CANVAS_MIN_HEIGHT - 28,
              paddingLeft: BEAT_TIMELINE_PADDING,
            }}
          >
            {displayBeats.map((beat, index) => (
              <div
                key={`marker-${beat.id}`}
                className="absolute top-0 bottom-0 w-px bg-[#aeb8b2]/35"
                style={{
                  left: (beat.startTime ?? 0) * BEAT_TIMELINE_PX_PER_MIN,
                }}
                aria-hidden
              >
                <div
                  className="absolute -top-0.5 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full border-2 border-white shadow-sm"
                  style={{ backgroundColor: beatColor(beat, index) }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
