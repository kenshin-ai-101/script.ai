"use client";

import { memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus } from "lucide-react";

import { BEAT_TIMELINE_PX_PER_MIN } from "@/lib/beat-board-layout";

type PendingPosition = { sx: number; sy: number; hide: boolean };

type BeatMemoAddButtonProps = {
  containerRef: React.RefObject<HTMLDivElement | null>;
  pxPerMin?: number;
  minVisibleY?: number;
  ariaLabel: string;
  onAdd: (input: { timestamp: number; x: number; y: number }) => void;
};

/** Production-style hover 「+」 — follows cursor on the memo dot grid. */
export const BeatMemoAddButton = memo(function BeatMemoAddButton({
  containerRef,
  pxPerMin = BEAT_TIMELINE_PX_PER_MIN,
  minVisibleY = 48,
  ariaLabel,
  onAdd,
}: BeatMemoAddButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const visibleRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<PendingPosition | null>(null);
  const anchorRef = useRef({ x: 0, y: 0, minute: 0 });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const applyPosition = () => {
      rafRef.current = null;
      const pending = pendingRef.current;
      pendingRef.current = null;
      const button = buttonRef.current;
      if (!button || !pending) return;

      if (pending.hide) {
        if (visibleRef.current) {
          button.style.visibility = "hidden";
          button.style.pointerEvents = "none";
          visibleRef.current = false;
        }
        return;
      }

      if (!visibleRef.current) {
        button.style.visibility = "visible";
        button.style.pointerEvents = "auto";
        visibleRef.current = true;
      }
      button.style.left = `${pending.sx}px`;
      button.style.top = `${pending.sy}px`;
    };

    const schedule = (next: PendingPosition) => {
      pendingRef.current = next;
      if (rafRef.current == null) {
        rafRef.current = requestAnimationFrame(applyPosition);
      }
    };

    const onMouseMove = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const sx = event.clientX - rect.left;
      const sy = event.clientY - rect.top;

      if (sy < minVisibleY) {
        schedule({ sx, sy, hide: true });
        return;
      }

      const blocked = document
        .elementsFromPoint(event.clientX, event.clientY)
        .some(
          (el) =>
            el.closest('[data-memo-card="true"]') != null ||
            el.closest('[data-memo-timestamp-handle="true"]') != null,
        );

      if (blocked) {
        schedule({ sx, sy, hide: true });
        return;
      }

      const minute = Math.max(0, Math.round(sx / pxPerMin));
      anchorRef.current = { x: sx, y: sy, minute };
      schedule({ sx, sy, hide: false });
    };

    const onMouseLeave = () => {
      schedule({ sx: 0, sy: 0, hide: true });
    };

    container.addEventListener("mousemove", onMouseMove);
    container.addEventListener("mouseleave", onMouseLeave);

    return () => {
      container.removeEventListener("mousemove", onMouseMove);
      container.removeEventListener("mouseleave", onMouseLeave);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [containerRef, minVisibleY, pxPerMin]);

  if (!mounted || !containerRef.current) return null;

  return createPortal(
    <button
      ref={buttonRef}
      type="button"
      data-memo-add-button="true"
      className="absolute z-30 flex h-7 w-7 items-center justify-center rounded-full bg-[#1d503c] text-white shadow-lg"
      style={{
        left: 0,
        top: 0,
        visibility: "hidden",
        pointerEvents: "none",
        transform: "translate(-50%, -50%)",
      }}
      onClick={(event) => {
        event.stopPropagation();
        const { minute, x, y } = anchorRef.current;
        onAdd({ timestamp: minute, x, y });
      }}
      aria-label={ariaLabel}
    >
      <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
    </button>,
    containerRef.current,
  );
});
