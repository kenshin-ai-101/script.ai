"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { BeatTimelineCard } from "@/components/app/project/beats/BeatTimelineCard";
import { BeatTimelineRuler } from "@/components/app/project/beats/BeatTimelineRuler";
import {
  BEAT_ARRANGEMENT_STRIP_HEIGHT,
  BEAT_CANVAS_MIN_HEIGHT,
  BEAT_TIMELINE_PADDING,
  BEAT_TIMELINE_PX_PER_MIN,
  arrangementTimelineEndMinutes,
  beatCardLeftAtMinutes,
  beatColor,
  beatsArrangementSlots,
  beatTimelineWidth,
} from "@/lib/beat-board-layout";
import {
  type BeatResizeEdge,
  reorderBeatIds,
  resizeBeatFromDrag,
} from "@/lib/beat-timing";
import type { LoroBeat } from "@/lib/laper-loro";

const dotGridStyle = {
  backgroundColor: "#fbfcfc",
  backgroundImage:
    "radial-gradient(circle, rgba(126, 151, 140, 0.28) 1px, transparent 1px)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0",
} as const;

const DRAG_THRESHOLD_PX = 6;

type DragState = {
  beatId: string;
  pointerId: number;
  originX: number;
  moved: boolean;
  orderIds: string[];
};

type ResizeState = {
  beatId: string;
  edge: BeatResizeEdge;
  pointerId: number;
  originX: number;
  baseBeats: LoroBeat[];
  previewBeats: LoroBeat[];
};

type BeatBoardCanvasProps = {
  beats: LoroBeat[];
  selectedBeatId: string | null;
  editLabel: string;
  onSelectBeat: (beatId: string) => void;
  onEditBeat: (beatId: string) => void;
  onSwapWithNext: (beatId: string) => void | Promise<void>;
  onReorderBeats: (orderedIds: string[]) => void | Promise<void>;
  onResizeBeats: (beats: LoroBeat[]) => void | Promise<void>;
};

function beatsInOrder(beats: LoroBeat[], orderIds: string[]): LoroBeat[] {
  const byId = new Map(beats.map((beat) => [beat.id, beat]));
  return orderIds
    .map((id) => byId.get(id))
    .filter((beat): beat is LoroBeat => !!beat);
}

function beatsTimingEqual(a: LoroBeat[], b: LoroBeat[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((beat, index) => {
    const other = b[index];
    return (
      beat.id === other?.id &&
      beat.startTime === other.startTime &&
      beat.endTime === other.endTime
    );
  });
}

/** Production beats workspace — packed arrangement strip + dot grid. */
export function BeatBoardCanvas({
  beats,
  selectedBeatId,
  editLabel,
  onSelectBeat,
  onEditBeat,
  onSwapWithNext,
  onReorderBeats,
  onResizeBeats,
}: BeatBoardCanvasProps) {
  const baseOrderIds = useMemo(() => beats.map((beat) => beat.id), [beats]);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [resize, setResize] = useState<ResizeState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const resizeRef = useRef<ResizeState | null>(null);

  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);

  useEffect(() => {
    resizeRef.current = resize;
  }, [resize]);

  const previewOrderIds = drag?.orderIds ?? baseOrderIds;
  const orderedBeats = useMemo(
    () => beatsInOrder(beats, previewOrderIds),
    [beats, previewOrderIds],
  );
  const displayBeats = resize?.previewBeats ?? orderedBeats;
  const slots = useMemo(
    () => beatsArrangementSlots(displayBeats),
    [displayBeats],
  );
  const totalMinutes = arrangementTimelineEndMinutes(displayBeats);
  const trackWidth = beatTimelineWidth(totalMinutes);

  const beginDrag = useCallback(
    (beatId: string, pointerId: number, clientX: number) => {
      if (resizeRef.current) return;
      const next: DragState = {
        beatId,
        pointerId,
        originX: clientX,
        moved: false,
        orderIds: baseOrderIds,
      };
      dragRef.current = next;
      setDrag(next);
    },
    [baseOrderIds],
  );

  const beginResize = useCallback(
    (
      beatId: string,
      edge: BeatResizeEdge,
      pointerId: number,
      clientX: number,
    ) => {
      const base = beatsInOrder(beats, baseOrderIds);
      const next: ResizeState = {
        beatId,
        edge,
        pointerId,
        originX: clientX,
        baseBeats: base,
        previewBeats: base,
      };
      resizeRef.current = next;
      setResize(next);
    },
    [baseOrderIds, beats],
  );

  useEffect(() => {
    if (!drag) return;

    const onPointerMove = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current || event.pointerId !== current.pointerId) return;

      const delta = Math.abs(event.clientX - current.originX);
      const moved = current.moved || delta >= DRAG_THRESHOLD_PX;

      let orderIds = current.orderIds;
      if (moved) {
        const el = document.elementFromPoint(event.clientX, event.clientY);
        const row = el?.closest("[data-beat-arrangement-id]");
        const overId = row?.getAttribute("data-beat-arrangement-id");
        if (overId && overId !== current.beatId) {
          orderIds = reorderBeatIds(orderIds, current.beatId, overId);
        }
      }

      const next = { ...current, moved, orderIds };
      dragRef.current = next;
      setDrag(next);
    };

    const onPointerUp = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current || event.pointerId !== current.pointerId) return;
      dragRef.current = null;
      setDrag(null);

      if (current.moved) {
        if (current.orderIds.join("|") !== baseOrderIds.join("|")) {
          void onReorderBeats(current.orderIds);
        }
        return;
      }

      onSelectBeat(current.beatId);
      void onSwapWithNext(current.beatId);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [baseOrderIds, drag, onReorderBeats, onSelectBeat, onSwapWithNext]);

  useEffect(() => {
    if (!resize) return;

    const onPointerMove = (event: PointerEvent) => {
      const current = resizeRef.current;
      if (!current || event.pointerId !== current.pointerId) return;

      const deltaPx = event.clientX - current.originX;
      const deltaMinutes = deltaPx / BEAT_TIMELINE_PX_PER_MIN;
      const previewBeats = resizeBeatFromDrag(
        current.baseBeats,
        current.beatId,
        current.edge,
        deltaMinutes,
      );

      const next = { ...current, previewBeats };
      resizeRef.current = next;
      setResize(next);
    };

    const onPointerUp = (event: PointerEvent) => {
      const current = resizeRef.current;
      if (!current || event.pointerId !== current.pointerId) return;
      resizeRef.current = null;
      setResize(null);

      if (!beatsTimingEqual(current.baseBeats, current.previewBeats)) {
        void onResizeBeats(current.previewBeats);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [onResizeBeats, resize]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 overflow-x-auto border-b border-[#e1e7e4]/80 bg-[#fcfdfc]">
        <div style={{ width: trackWidth, minWidth: "100%" }}>
          <BeatTimelineRuler totalMinutes={totalMinutes} />
          <div
            className="relative px-0"
            style={{ height: BEAT_ARRANGEMENT_STRIP_HEIGHT }}
          >
            {slots.map(({ beat, layoutStart }, index) => (
              <div
                key={beat.id}
                data-beat-arrangement-id={beat.id}
                className="absolute bottom-3 top-3"
                style={{ left: beatCardLeftAtMinutes(layoutStart) }}
              >
                <BeatTimelineCard
                  beat={beat}
                  index={index}
                  selected={selectedBeatId === beat.id}
                  dragging={drag?.beatId === beat.id && drag.moved}
                  resizing={resize?.beatId === beat.id}
                  editLabel={editLabel}
                  onEdit={() => onEditBeat(beat.id)}
                  onDragStart={(event) => {
                    event.preventDefault();
                    beginDrag(beat.id, event.pointerId, event.clientX);
                  }}
                  onResizeStart={(edge, event) => {
                    beginResize(beat.id, edge, event.pointerId, event.clientX);
                  }}
                />
              </div>
            ))}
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
            {slots.map(({ beat, layoutStart }, index) => (
              <div
                key={`marker-${beat.id}`}
                className="absolute top-0 bottom-0 w-px bg-[#aeb8b2]/35"
                style={{ left: layoutStart * BEAT_TIMELINE_PX_PER_MIN }}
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
