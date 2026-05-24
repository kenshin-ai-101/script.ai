"use client";

import { memo, useEffect, useRef } from "react";

const CURVE_BIAS = 0.5;
const PULSE_CYCLE_MS = 4000;
/** Default relation edge stroke (matches laper.ai showcase on dot grid). */
const EDGE_STROKE = "rgba(160, 160, 160, 0.85)";

type Point = { x: number; y: number };

type Edge = {
  from: number;
  to: number;
  label: string;
};

type PointEdge = {
  from: Point;
  to: Point;
  cp1?: Point;
  cp2?: Point;
  label?: string;
};

type TriangleConnectionLinesProps = {
  containerWidth: number;
  containerHeight: number;
  edges?: Edge[];
  /** When set, overrides the default 3-node demo layout. */
  nodes?: Point[];
  /** Direct anchor-to-anchor edges (scene board flow lines). */
  pointEdges?: PointEdge[];
  /** Hide relation labels and node glow (flow-line mode). */
  flowLines?: boolean;
  /** Override default relation edge stroke (scene board uses muted sage). */
  strokeStyle?: string;
  lineWidth?: number;
};

function cssVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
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
): Point {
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

function controlPoints(x0: number, y0: number, x1: number, y1: number): {
  cp1x: number;
  cp1y: number;
  cp2x: number;
  cp2y: number;
} {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx);
  const offset = Math.min(dist * 0.4, 100);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const absCos = Math.abs(cos);
  const absSin = Math.abs(sin);

  if (absCos > 0.7) {
    return { cp1x: x0 + offset * cos, cp1y: y0, cp2x: x1 - offset * cos, cp2y: y1 };
  }
  if (absSin > 0.7) {
    return { cp1x: x0, cp1y: y0 + offset * sin, cp2x: x1, cp2y: y1 - offset * sin };
  }
  return {
    cp1x: x0 + offset * cos * CURVE_BIAS,
    cp1y: y0 + offset * sin * CURVE_BIAS,
    cp2x: x1 - offset * cos * CURVE_BIAS,
    cp2y: y1 - offset * sin * CURVE_BIAS,
  };
}

function nodePositions(width: number, height: number): Point[] {
  return [
    { x: 166.8, y: height - 48 - 88 },
    { x: width - 48 - 118.8, y: height - 48 - 88 },
    { x: width / 2, y: 232.8 },
  ];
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
  strokeStyle: string,
  lineWidth: number,
) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x1, y1);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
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
      ? { active: true, progress: phase / 0.25 }
      : phase >= 0.6 && phase < 0.85
        ? { active: true, progress: (phase - 0.6) / 0.25 }
        : { active: false, progress: 0 };

  if (!active.active) return;

  const eased = 0.5 * (1 - (1 - active.progress) ** 2);
  const fade = Math.min(3 * active.progress, 1) * Math.min(3 * (1 - active.progress), 1);

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  const segments = [
    { start: 0.5 - eased - 0.1, end: 0.5 - eased + 0.05 },
    { start: 0.5 + eased - 0.05, end: 0.5 + eased + 0.1 },
  ];

  for (const { start, end } of segments) {
    const t0 = Math.max(0, Math.min(1, start));
    const t1 = Math.max(0, Math.min(1, end));
    if (t0 >= t1) continue;

    for (let i = 0; i < 10; i++) {
      const t = t0 + (i / 10) * (t1 - t0);
      const { x, y } = cubicPoint(t, x0, y0, cp1x, cp1y, cp2x, cp2y, x1, y1);
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = `color-mix(in srgb, ${cssVar("--background", "#fff")} ${Math.round(0.5 * fade * 100)}%, transparent)`;
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  label: string,
) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;

  ctx.font = "600 11px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const textWidth = ctx.measureText(label).width;
  const padX = 10;
  const padY = 6;
  const boxW = textWidth + padX * 2;
  const boxH = 16;
  const rx = 10;

  ctx.fillStyle = cssVar("--background", "#fff");
  ctx.beginPath();
  ctx.roundRect(mx - boxW / 2, my - boxH / 2 - 2, boxW, boxH, rx);
  ctx.fill();

  ctx.strokeStyle = `${cssVar("--chart-4", "hsl(var(--chart-4))")}60`;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = cssVar("--primary", "hsl(var(--primary))");
  ctx.fillText(label, mx, my);
}

function drawNodeGlow(ctx: CanvasRenderingContext2D, point: Point) {
  const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, 12);
  gradient.addColorStop(0, `${cssVar("--primary", "hsl(var(--primary))")}80`);
  gradient.addColorStop(1, "transparent");
  ctx.beginPath();
  ctx.arc(point.x, point.y, 12, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = cssVar("--primary", "hsl(var(--primary))");
  ctx.fill();
}

export const TriangleConnectionLines = memo(function TriangleConnectionLines({
  containerWidth,
  containerHeight,
  edges = [],
  nodes: nodesOverride,
  pointEdges,
  flowLines = false,
  strokeStyle = EDGE_STROKE,
  lineWidth = 3.5,
}: TriangleConnectionLinesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || containerWidth === 0 || containerHeight === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = containerWidth * dpr;
    canvas.height = containerHeight * dpr;
    canvas.style.width = `${containerWidth}px`;
    canvas.style.height = `${containerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nodes =
      nodesOverride && nodesOverride.length > 0
        ? nodesOverride
        : nodePositions(containerWidth, containerHeight);

    const paint = (timestamp: number) => {
      ctx.clearRect(0, 0, containerWidth, containerHeight);

      if (pointEdges?.length) {
        pointEdges.forEach((edge, index) => {
          const { x: x0, y: y0 } = edge.from;
          const { x: x1, y: y1 } = edge.to;
          const controls =
            edge.cp1 && edge.cp2
              ? {
                  cp1x: edge.cp1.x,
                  cp1y: edge.cp1.y,
                  cp2x: edge.cp2.x,
                  cp2y: edge.cp2.y,
                }
              : controlPoints(x0, y0, x1, y1);

          drawCurve(
            ctx,
            x0,
            y0,
            controls.cp1x,
            controls.cp1y,
            controls.cp2x,
            controls.cp2y,
            x1,
            y1,
            strokeStyle,
            lineWidth,
          );
          drawPulse(
            ctx,
            x0,
            y0,
            controls.cp1x,
            controls.cp1y,
            controls.cp2x,
            controls.cp2y,
            x1,
            y1,
            timestamp + (PULSE_CYCLE_MS / 3) * index,
          );
          if (edge.label) {
            drawLabel(ctx, x0, y0, x1, y1, edge.label);
          }
        });
      } else {
        edges.forEach((edge, index) => {
          const from = nodes[edge.from];
          const to = nodes[edge.to];
          if (!from || !to) return;
          const { cp1x, cp1y, cp2x, cp2y } = controlPoints(
            from.x,
            from.y,
            to.x,
            to.y,
          );

          drawCurve(
            ctx,
            from.x,
            from.y,
            cp1x,
            cp1y,
            cp2x,
            cp2y,
            to.x,
            to.y,
            strokeStyle,
            lineWidth,
          );
          drawPulse(
            ctx,
            from.x,
            from.y,
            cp1x,
            cp1y,
            cp2x,
            cp2y,
            to.x,
            to.y,
            timestamp + (PULSE_CYCLE_MS / 3) * index,
          );
          drawLabel(ctx, from.x, from.y, to.x, to.y, edge.label);
        });

        if (!flowLines) {
          nodes.forEach((node) => drawNodeGlow(ctx, node));
        }
      }

      frameRef.current = requestAnimationFrame(paint);
    };

    frameRef.current = requestAnimationFrame(paint);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [
    containerWidth,
    containerHeight,
    edges,
    nodesOverride,
    pointEdges,
    flowLines,
    strokeStyle,
    lineWidth,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0"
      style={{ zIndex: 1 }}
      aria-hidden
    />
  );
});
