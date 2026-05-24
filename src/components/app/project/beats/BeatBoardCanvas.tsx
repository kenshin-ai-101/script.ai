"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { BeatMemoAddButton } from "@/components/app/project/beats/BeatMemoAddButton";
import { BeatMemoCard } from "@/components/app/project/beats/BeatMemoCard";
import { BeatMemoConnectionCanvas } from "@/components/app/project/beats/BeatMemoConnectionCanvas";
import { BeatMemoTimestampHandles } from "@/components/app/project/beats/BeatMemoTimestampHandles";
import { BeatTimelineCard } from "@/components/app/project/beats/BeatTimelineCard";
import { BeatTimelineRuler } from "@/components/app/project/beats/BeatTimelineRuler";
import { DotGridWorkspace } from "@/components/ui/DotGridWorkspace";
import {
  BEAT_ARRANGEMENT_STRIP_HEIGHT,
  BEAT_CANVAS_MIN_HEIGHT,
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
import {
  MEMO_CARD_MIN_HEIGHT,
  MEMO_CARD_WIDTH,
  memoCardLayouts,
  memoCardPosition,
} from "@/lib/beat-memo-layout";
import type { LoroBeat, LoroInspirationCard } from "@/lib/laper-loro";
import {
  PROJECT_TIMELINE_DOT_GRID,
  PROJECT_TIMELINE_DOT_GRID_BG,
} from "@/lib/project-dot-grid";

const DRAG_THRESHOLD_PX = 6;
const MEMO_DRAG_THRESHOLD_PX = 4;

type MemoDragState = {
  cardId: string;
  pointerId: number;
  originX: number;
  originY: number;
  startLeft: number;
  startTop: number;
  moved: boolean;
};

type MemoPreviewState = Record<
  string,
  Partial<{ x: number; y: number; timestamp: number }>
>;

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
  editMemoLabel: string;
  addMemoAriaLabel: string;
  memoEmptyLabel: string;
  unnamedBeatLabel: string;
  memoCards: LoroInspirationCard[];
  onSelectBeat: (beatId: string) => void;
  onEditBeat: (beatId: string) => void;
  onSwapWithNext: (beatId: string) => void | Promise<void>;
  onCreateMemo: (input: {
    timestamp: number;
    beatId?: string;
    x: number;
    y: number;
  }) => void;
  onEditMemo: (cardId: string, memoId: string) => void;
  onUpdateMemoPosition: (
    cardId: string,
    position: { x: number; y: number },
  ) => void | Promise<void>;
  onUpdateMemoTimestamp: (
    cardId: string,
    timestamp: number,
  ) => void | Promise<void>;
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
  editMemoLabel,
  addMemoAriaLabel,
  memoEmptyLabel,
  unnamedBeatLabel,
  memoCards,
  onSelectBeat,
  onEditBeat,
  onSwapWithNext,
  onCreateMemo,
  onEditMemo,
  onUpdateMemoPosition,
  onUpdateMemoTimestamp,
  onReorderBeats,
  onResizeBeats,
}: BeatBoardCanvasProps) {
  const baseOrderIds = useMemo(() => beats.map((beat) => beat.id), [beats]);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [resize, setResize] = useState<ResizeState | null>(null);
  const [memoDrag, setMemoDrag] = useState<MemoDragState | null>(null);
  const [memoPreview, setMemoPreview] = useState<MemoPreviewState>({});
  const memoCanvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const memoDragRef = useRef<MemoDragState | null>(null);
  const resizeRef = useRef<ResizeState | null>(null);
  const baseOrderIdsRef = useRef(baseOrderIds);
  const handlersRef = useRef({
    onReorderBeats,
    onSelectBeat,
    onSwapWithNext,
    onResizeBeats,
  });

  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);

  useEffect(() => {
    memoDragRef.current = memoDrag;
  }, [memoDrag]);

  useEffect(() => {
    resizeRef.current = resize;
  }, [resize]);

  useEffect(() => {
    baseOrderIdsRef.current = baseOrderIds;
  }, [baseOrderIds]);

  useEffect(() => {
    handlersRef.current = {
      onReorderBeats,
      onSelectBeat,
      onSwapWithNext,
      onResizeBeats,
    };
  }, [onReorderBeats, onResizeBeats, onSelectBeat, onSwapWithNext]);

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
  const memoCanvasHeight = useMemo(
    () =>
      Math.max(
        BEAT_CANVAS_MIN_HEIGHT - 40,
        ...memoCards.map((card) => {
          const { top } = memoCardPosition(card, trackWidth);
          return top + MEMO_CARD_MIN_HEIGHT + 48;
        }),
      ),
    [memoCards, trackWidth],
  );
  const visibleMemoCards = useMemo(
    () => memoCards.filter((card) => card.inspirations.length > 0),
    [memoCards],
  );
  const memoLayoutOverrides = memoPreview;
  const memoLayouts = useMemo(
    () => memoCardLayouts(visibleMemoCards, trackWidth, memoLayoutOverrides),
    [visibleMemoCards, memoLayoutOverrides, trackWidth],
  );


  const beatColorById = useMemo(() => {
    const colors = new Map<string, string>();
    displayBeats.forEach((beat, index) => {
      colors.set(beat.id, beatColor(beat, index));
    });
    return colors;
  }, [displayBeats]);

  const beatIdAtTimestamp = useCallback(
    (timestamp: number): string | undefined => {
      const direct = displayBeats.find(
        (beat) =>
          timestamp >= (beat.startTime ?? 0) && timestamp <= (beat.endTime ?? 0),
      );
      if (direct) return direct.id;
      const preceding = [...displayBeats]
        .reverse()
        .find((beat) => (beat.startTime ?? 0) <= timestamp);
      return preceding?.id ?? displayBeats[0]?.id;
    },
    [displayBeats],
  );

  const handleMemoAddFromHover = useCallback(
    (input: { timestamp: number; x: number; y: number }) => {
      onCreateMemo({
        timestamp: input.timestamp,
        beatId: beatIdAtTimestamp(input.timestamp),
        x: input.x,
        y: input.y,
      });
    },
    [beatIdAtTimestamp, onCreateMemo],
  );

  const handleMemoCanvasDoubleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-memo-card]")) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const x = Math.max(0, event.clientX - rect.left);
      const y = Math.max(0, event.clientY - rect.top);
      const timestamp = Math.max(
        0,
        Math.round((x / BEAT_TIMELINE_PX_PER_MIN) * 10) / 10,
      );
      onCreateMemo({
        timestamp,
        beatId: beatIdAtTimestamp(timestamp),
        x,
        y,
      });
    },
    [beatIdAtTimestamp, onCreateMemo],
  );

  const beginMemoDrag = useCallback(
    (
      cardId: string,
      pointerId: number,
      clientX: number,
      clientY: number,
      startLeft: number,
      startTop: number,
      target: HTMLDivElement,
    ) => {
      const next: MemoDragState = {
        cardId,
        pointerId,
        originX: clientX,
        originY: clientY,
        startLeft,
        startTop,
        moved: false,
      };
      memoDragRef.current = next;
      setMemoDrag(next);
      target.setPointerCapture(pointerId);
    },
    [],
  );

  const handleMemoTimestampPreview = useCallback(
    (cardId: string, timestamp: number) => {
      setMemoPreview((prev) => ({
        ...prev,
        [cardId]: { ...prev[cardId], timestamp },
      }));
    },
    [],
  );

  const handleMemoTimestampChange = useCallback(
    (cardId: string, timestamp: number) => {
      setMemoPreview((prev) => {
        const next = { ...prev };
        delete next[cardId];
        return next;
      });
      void onUpdateMemoTimestamp(cardId, timestamp);
    },
    [onUpdateMemoTimestamp],
  );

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
      captureTarget: HTMLElement | null,
    ) => {
      if (dragRef.current) return;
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
      onSelectBeat(beatId);
      captureTarget?.setPointerCapture(pointerId);
    },
    [baseOrderIds, beats, onSelectBeat],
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
        const baseKey = baseOrderIdsRef.current.join("|");
        if (current.orderIds.join("|") !== baseKey) {
          void handlersRef.current.onReorderBeats(current.orderIds);
        }
        return;
      }

      handlersRef.current.onSelectBeat(current.beatId);
      void handlersRef.current.onSwapWithNext(current.beatId);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [drag]);

  useEffect(() => {
    if (!resize) return;

    const previousCursor = document.body.style.cursor;
    const previousUserSelect = document.body.style.userSelect;
    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";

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
        { snap: false },
      );

      const next = { ...current, previewBeats };
      resizeRef.current = next;
      setResize(next);
    };

    const onPointerUp = (event: PointerEvent) => {
      const current = resizeRef.current;
      if (!current || event.pointerId !== current.pointerId) return;

      const deltaPx = event.clientX - current.originX;
      const deltaMinutes = deltaPx / BEAT_TIMELINE_PX_PER_MIN;
      const committedBeats = resizeBeatFromDrag(
        current.baseBeats,
        current.beatId,
        current.edge,
        deltaMinutes,
        { snap: true },
      );

      resizeRef.current = null;
      setResize(null);

      if (!beatsTimingEqual(current.baseBeats, committedBeats)) {
        void handlersRef.current.onResizeBeats(committedBeats);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousUserSelect;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [resize]);

  useEffect(() => {
    if (!memoDrag) return;

    const onPointerMove = (event: PointerEvent) => {
      const current = memoDragRef.current;
      if (!current || event.pointerId !== current.pointerId) return;

      const dx = event.clientX - current.originX;
      const dy = event.clientY - current.originY;
      const moved =
        current.moved ||
        Math.hypot(dx, dy) >= MEMO_DRAG_THRESHOLD_PX;
      const left = Math.max(8, current.startLeft + dx);
      const top = Math.max(60, current.startTop + dy);

      setMemoPreview((prev) => ({
        ...prev,
        [current.cardId]: { ...prev[current.cardId], x: left, y: top },
      }));

      const next = { ...current, moved };
      memoDragRef.current = next;
      setMemoDrag(next);
    };

    const onPointerUp = (event: PointerEvent) => {
      const current = memoDragRef.current;
      if (!current || event.pointerId !== current.pointerId) return;

      const dx = event.clientX - current.originX;
      const dy = event.clientY - current.originY;
      const left = Math.max(8, current.startLeft + dx);
      const top = Math.max(60, current.startTop + dy);

      memoDragRef.current = null;
      setMemoDrag(null);

      if (current.moved || Math.hypot(dx, dy) >= MEMO_DRAG_THRESHOLD_PX) {
        void onUpdateMemoPosition(current.cardId, { x: left, y: top });
      }

      setMemoPreview((prev) => {
        const nextPreview = { ...prev };
        delete nextPreview[current.cardId];
        return nextPreview;
      });
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [memoDrag, onUpdateMemoPosition]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 overflow-x-auto border-b border-[#e1e7e4]/80 bg-[#fcfdfc]">
        <div style={{ width: trackWidth, minWidth: "100%" }}>
          <BeatTimelineRuler durationMinutes={totalMinutes} />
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
                  resizingEdge={
                    resize?.beatId === beat.id ? resize.edge : null
                  }
                  editLabel={editLabel}
                  onEdit={() => onEditBeat(beat.id)}
                  onDragStart={(event) => {
                    event.preventDefault();
                    beginDrag(beat.id, event.pointerId, event.clientX);
                  }}
                  onResizeStart={(edge, event) => {
                    event.preventDefault();
                    beginResize(
                      beat.id,
                      edge,
                      event.pointerId,
                      event.clientX,
                      event.currentTarget as HTMLElement,
                    );
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <DotGridWorkspace
        className="relative min-h-0 flex-1 overflow-hidden"
        backgroundColor={PROJECT_TIMELINE_DOT_GRID_BG}
        grid={PROJECT_TIMELINE_DOT_GRID}
        contentStyle={{ minHeight: BEAT_CANVAS_MIN_HEIGHT }}
      >
        <div style={{ width: trackWidth, minWidth: "100%" }}>
          <BeatTimelineRuler
            durationMinutes={totalMinutes}
            className="bg-background/90"
          />
          <div
            ref={memoCanvasRef}
            className="relative"
            onDoubleClick={handleMemoCanvasDoubleClick}
            style={{
              minHeight: BEAT_CANVAS_MIN_HEIGHT - 40,
              height: memoCanvasHeight,
            }}
          >
            <BeatMemoAddButton
              containerRef={memoCanvasRef}
              ariaLabel={addMemoAriaLabel}
              onAdd={handleMemoAddFromHover}
            />
            <BeatMemoConnectionCanvas
              containerRef={memoCanvasRef}
              layouts={memoLayouts}
            />
            <BeatMemoTimestampHandles
              cardIds={visibleMemoCards.map((card) => ({
                id: card.id,
                timestamp: card.timestamp ?? 0,
              }))}
              durationMinutes={totalMinutes}
              previewTimestamps={Object.fromEntries(
                Object.entries(memoPreview)
                  .filter(([, value]) => value.timestamp != null)
                  .map(([id, value]) => [id, value.timestamp as number]),
              )}
              onTimestampPreview={handleMemoTimestampPreview}
              onTimestampChange={handleMemoTimestampChange}
            />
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
            {visibleMemoCards.map((card) => {
              const layout = memoLayouts.find((item) => item.cardId === card.id);
              const memo = card.inspirations[0];
              if (!layout || !memo) return null;
              const accent =
                (card.beatId && beatColorById.get(card.beatId)) ?? "#1f5a42";
              return (
                <BeatMemoCard
                  key={card.id}
                  card={{
                    ...card,
                    timestamp: layout.timestamp,
                    x: layout.left,
                    y: layout.top,
                  }}
                  left={layout.left}
                  top={layout.top}
                  accentColor={accent}
                  editLabel={editMemoLabel}
                  emptyLabel={memoEmptyLabel}
                  dragging={memoDrag?.cardId === card.id && memoDrag.moved}
                  onEdit={() => onEditMemo(card.id, memo.id)}
                  onPointerDown={(event) => {
                    if (
                      (event.target as HTMLElement).closest("[data-no-drag]")
                    ) {
                      return;
                    }
                    beginMemoDrag(
                      card.id,
                      event.pointerId,
                      event.clientX,
                      event.clientY,
                      layout.left,
                      layout.top,
                      event.currentTarget,
                    );
                  }}
                />
              );
            })}
            {selectedBeatId &&
            !memoCards.some((card) => card.beatId === selectedBeatId)
              ? slots
                  .filter(({ beat }) => beat.id === selectedBeatId)
                  .map(({ layoutStart }) => (
                    <div
                      key="selected-beat-empty-memo"
                      className="absolute z-10 rounded-md border border-dashed border-[#d8deda] bg-white/70 px-3 py-2 text-[12px] text-[#89928e]"
                      style={{
                        left: Math.max(8, beatCardLeftAtMinutes(layoutStart) + 16),
                        top: 40,
                        width: MEMO_CARD_WIDTH,
                      }}
                    >
                      {memoEmptyLabel}
                    </div>
                  ))
              : null}
          </div>
        </div>
      </DotGridWorkspace>
    </div>
  );
}
