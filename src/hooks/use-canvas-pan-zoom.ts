"use client";

import { useEffect, useRef, useState } from "react";
import { select } from "d3-selection";
import { zoom, zoomIdentity, type ZoomTransform } from "d3-zoom";

const MIN_SCALE = 0.35;
const MAX_SCALE = 2.5;

export type CanvasPanZoomState = {
  x: number;
  y: number;
  k: number;
};

function toState(transform: ZoomTransform): CanvasPanZoomState {
  return { x: transform.x, y: transform.y, k: transform.k };
}

/** Pan/zoom a canvas layer with d3-zoom (production location board pattern). */
export function useCanvasPanZoom(initial?: Partial<CanvasPanZoomState>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState<CanvasPanZoomState>(() => ({
    x: initial?.x ?? 0,
    y: initial?.y ?? 0,
    k: initial?.k ?? 1,
  }));

  useEffect(() => {
    const container = containerRef.current;
    const layer = layerRef.current;
    if (!container || !layer) return;

    const behavior = zoom<HTMLDivElement, unknown>()
      .scaleExtent([MIN_SCALE, MAX_SCALE])
      .filter((event) => {
        if (event.type === "wheel") return true;
        const target = event.target as HTMLElement | null;
        if (target?.closest("[data-canvas-node='true']")) return false;
        return event.type === "mousedown" || event.type === "touchstart";
      })
      .on("zoom", (event) => {
        const next = event.transform;
        layer.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.k})`;
        setTransform(toState(next));
      });

    const selection = select(container);
    selection.call(behavior);
    const initialTransform = zoomIdentity
      .translate(transform.x, transform.y)
      .scale(transform.k);
    selection.call(behavior.transform, initialTransform);

    return () => {
      selection.on(".zoom", null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once; initial transform applied above
  }, []);

  return { containerRef, layerRef, transform, MIN_SCALE, MAX_SCALE };
}

export function loadCanvasViewport(
  storageKey: string,
): Partial<CanvasPanZoomState> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CanvasPanZoomState>;
    if (typeof parsed.k !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCanvasViewport(
  storageKey: string,
  state: CanvasPanZoomState,
) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    /* ignore quota */
  }
}
