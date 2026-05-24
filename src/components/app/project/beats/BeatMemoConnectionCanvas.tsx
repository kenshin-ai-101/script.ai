"use client";

import { memo, useEffect, useRef } from "react";

import {
  hashPhaseSeed,
  type MemoCardLayout,
} from "@/lib/beat-memo-layout";

const PULSE_CYCLE_MS = 4000;
const LINE_STROKE = "rgba(82, 108, 75, 0.55)";

function controlPoints(x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const offset = Math.min(Math.max(dist * 0.35, 48), 140);
  return {
    cp1x: x0 + dx * 0.15,
    cp1y: y0 + offset * 0.35,
    cp2x: x1 - dx * 0.1,
    cp2y: y1 - offset * 0.45,
  };
}

function cubicPoint(
  t: number,
  x0: number,
  y0: number,
  cp1x: number,
  cp1y: number,
  cp2x: number,
  cp2y: number,
  x1: number,
  y1: number,
) {
  const u = 1 - t;
  const u2 = u * u;
  const u3 = u2 * u;
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: u3 * x0 + 3 * u2 * t * cp1x + 3 * u * t2 * cp2x + t3 * x1,
    y: u3 * y0 + 3 * u2 * t * cp1y + 3 * u * t2 * cp2y + t3 * y1,
  };
}

function drawCurve(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cp1x: number,
  cp1y: number,
  cp2x: number,
  cp2y: number,
  x1: number,
  y1: number,
) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x1, y1);
  ctx.strokeStyle = LINE_STROKE;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.stroke();
}

function drawPulse(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cp1x: number,
  cp1y: number,
  cp2x: number,
  cp2y: number,
  x1: number,
  y1: number,
  phaseMs: number,
) {
  const phase = (phaseMs % PULSE_CYCLE_MS) / PULSE_CYCLE_MS;
  const active =
    phase < 0.25
      ? { progress: phase / 0.25 }
      : phase >= 0.6 && phase < 0.85
        ? { progress: (phase - 0.6) / 0.25 }
        : null;

  if (!active) return;

  const eased = 0.5 * (1 - (1 - active.progress) ** 2);
  const fade =
    Math.min(3 * active.progress, 1) * Math.min(3 * (1 - active.progress), 1);

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (const center of [0.5 - eased, 0.5 + eased]) {
    for (let i = 0; i < 8; i++) {
      const t = Math.max(0, Math.min(1, center - 0.06 + (i / 8) * 0.12));
      const { x, y } = cubicPoint(
        t,
        x0,
        y0,
        cp1x,
        cp1y,
        cp2x,
        cp2y,
        x1,
        y1,
      );
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(29, 80, 60, ${0.35 * fade})`;
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawConnection(
  ctx: CanvasRenderingContext2D,
  layout: MemoCardLayout,
  timeMs: number,
) {
  const fromX = layout.anchorX;
  const fromY = layout.anchorY;
  const toX = layout.left + layout.width / 2;
  const toY = layout.top;
  const { cp1x, cp1y, cp2x, cp2y } = controlPoints(fromX, fromY, toX, toY);

  drawCurve(ctx, fromX, fromY, cp1x, cp1y, cp2x, cp2y, toX, toY);
  drawPulse(
    ctx,
    fromX,
    fromY,
    cp1x,
    cp1y,
    cp2x,
    cp2y,
    toX,
    toY,
    timeMs + hashPhaseSeed(layout.cardId),
  );

  ctx.beginPath();
  ctx.arc(fromX, fromY, 3, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(234, 88, 12, 0.95)";
  ctx.fill();
  ctx.strokeStyle = "#fcfdfc";
  ctx.lineWidth = 2;
  ctx.stroke();
}

type BeatMemoConnectionCanvasProps = {
  containerRef: React.RefObject<HTMLDivElement | null>;
  layouts: MemoCardLayout[];
};

/** Animated canvas lines from memo timestamp anchors to memo cards. */
export const BeatMemoConnectionCanvas = memo(function BeatMemoConnectionCanvas({
  containerRef,
  layouts,
}: BeatMemoConnectionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number | null>(null);
  const layoutsRef = useRef(layouts);

  useEffect(() => {
    layoutsRef.current = layouts;
  }, [layouts]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let active = true;

    const paint = (timeMs: number) => {
      if (!active) return;

      const { clientWidth, clientHeight } = container;
      if (canvas.width !== clientWidth || canvas.height !== clientHeight) {
        canvas.width = clientWidth;
        canvas.height = clientHeight;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const layout of layoutsRef.current) {
        drawConnection(ctx, layout, timeMs);
      }

      frameRef.current = requestAnimationFrame(paint);
    };

    frameRef.current = requestAnimationFrame(paint);

    return () => {
      active = false;
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[1]"
      aria-hidden
    />
  );
});
