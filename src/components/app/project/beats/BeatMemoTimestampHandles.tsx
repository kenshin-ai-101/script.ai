"use client";

import { memo, useEffect, useRef } from "react";

import { BEAT_TIMELINE_PX_PER_MIN } from "@/lib/beat-board-layout";
import {
  MEMO_TIMESTAMP_HANDLE_TOP,
  memoTimestampX,
} from "@/lib/beat-memo-layout";

type BeatMemoTimestampHandlesProps = {
  cardIds: Array<{ id: string; timestamp: number }>;
  durationMinutes: number;
  previewTimestamps?: Record<string, number>;
  onTimestampPreview?: (cardId: string, timestamp: number) => void;
  onTimestampChange: (cardId: string, timestamp: number) => void;
};

type DragState = {
  cardId: string;
  pointerId: number;
  startTimestamp: number;
  accumulatedPx: number;
};

/** Draggable timestamp dots on the memo timeline rail. */
export const BeatMemoTimestampHandles = memo(function BeatMemoTimestampHandles({
  cardIds,
  durationMinutes,
  previewTimestamps,
  onTimestampPreview,
  onTimestampChange,
}: BeatMemoTimestampHandlesProps) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 overflow-visible"
      style={{ height: 54, zIndex: 24 }}
    >
      {cardIds.map(({ id, timestamp }) => (
        <BeatMemoTimestampHandle
          key={id}
          cardId={id}
          timestamp={previewTimestamps?.[id] ?? timestamp}
          durationMinutes={durationMinutes}
          onTimestampPreview={onTimestampPreview}
          onTimestampChange={onTimestampChange}
        />
      ))}
    </div>
  );
});

function BeatMemoTimestampHandle({
  cardId,
  timestamp,
  durationMinutes,
  onTimestampPreview,
  onTimestampChange,
}: {
  cardId: string;
  timestamp: number;
  durationMinutes: number;
  onTimestampPreview?: (cardId: string, timestamp: number) => void;
  onTimestampChange: (cardId: string, timestamp: number) => void;
}) {
  const handleRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    const handle = handleRef.current;
    if (!handle) return;
    handle.style.left = `${memoTimestampX(timestamp)}px`;
  }, [timestamp]);

  useEffect(() => {
    const handle = handleRef.current;
    if (!handle) return;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      dragRef.current = {
        cardId,
        pointerId: event.pointerId,
        startTimestamp: timestamp,
        accumulatedPx: 0,
      };
      handle.style.cursor = "grabbing";
      handle.style.zIndex = "50";
    };

    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      drag.accumulatedPx += event.movementX;
      const deltaMinutes = Math.round(
        drag.accumulatedPx / BEAT_TIMELINE_PX_PER_MIN,
      );
      const next = Math.max(
        0,
        Math.min(durationMinutes, drag.startTimestamp + deltaMinutes),
      );
      handle.style.left = `${memoTimestampX(next)}px`;
      onTimestampPreview?.(cardId, next);
    };

    const onPointerUp = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const deltaMinutes = Math.round(
        drag.accumulatedPx / BEAT_TIMELINE_PX_PER_MIN,
      );
      const next = Math.max(
        0,
        Math.min(durationMinutes, drag.startTimestamp + deltaMinutes),
      );
      dragRef.current = null;
      handle.style.cursor = "grab";
      handle.style.zIndex = "";
      if (next !== drag.startTimestamp) {
        onTimestampChange(cardId, next);
      }
    };

    handle.addEventListener("pointerdown", onPointerDown);
    handle.addEventListener("pointermove", onPointerMove);
    handle.addEventListener("pointerup", onPointerUp);
    handle.addEventListener("pointercancel", onPointerUp);

    return () => {
      handle.removeEventListener("pointerdown", onPointerDown);
      handle.removeEventListener("pointermove", onPointerMove);
      handle.removeEventListener("pointerup", onPointerUp);
      handle.removeEventListener("pointercancel", onPointerUp);
    };
  }, [
    cardId,
    durationMinutes,
    onTimestampChange,
    onTimestampPreview,
    timestamp,
  ]);

  return (
    <div
      ref={handleRef}
      className="absolute rounded-full pointer-events-auto"
      style={{
        top: MEMO_TIMESTAMP_HANDLE_TOP,
        width: 14,
        height: 14,
        background: "#ea580c",
        border: "2px solid #fcfdfc",
        boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
        transform: "translateX(-50%)",
        cursor: "grab",
        zIndex: 25,
      }}
      data-memo-timestamp-handle="true"
      data-no-pan="true"
      aria-label="adjust memo timestamp"
    />
  );
}
