"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
} from "react";
import { PerlinNoise } from "./PerlinNoise";

/** Landing config `DDt` from laper.ai `index-*.js` */
export const LAPER_WAVES_DEFAULTS = {
  lineColor: "rgba(0, 0, 0, 0.04)",
  backgroundColor: "transparent",
  waveSpeedX: 0.05,
  waveSpeedY: 0.05,
  waveAmpX: 25,
  waveAmpY: 15,
  xGap: 20,
  yGap: 60,
  friction: 0.94,
  tension: 0.002,
  maxCursorMove: 50,
} as const;

export type WavesConfig = {
  lineColor?: string;
  backgroundColor?: string;
  waveSpeedX?: number;
  waveSpeedY?: number;
  waveAmpX?: number;
  waveAmpY?: number;
  xGap?: number;
  yGap?: number;
  friction?: number;
  tension?: number;
  maxCursorMove?: number;
};

type WavesRuntimeConfig = {
  lineColor: string;
  backgroundColor: string;
  waveSpeedX: number;
  waveSpeedY: number;
  waveAmpX: number;
  waveAmpY: number;
  xGap: number;
  yGap: number;
  friction: number;
  tension: number;
  maxCursorMove: number;
};

type GridPoint = {
  x: number;
  y: number;
  wave: { x: number; y: number };
  cursor: { x: number; y: number; vx: number; vy: number };
};

type CursorState = {
  x: number;
  y: number;
  lx: number;
  ly: number;
  sx: number;
  sy: number;
  v: number;
  vs: number;
  a: number;
  set: boolean;
};

type Bounds = { width: number; height: number; left: number; top: number };

/** Port of official `R($, G)` */
function projectPoint(
  point: GridPoint,
  includeCursor: boolean,
): { x: number; y: number } {
  const x = point.x + point.wave.x + (includeCursor ? point.cursor.x : 0);
  const y = point.y + point.wave.y + (includeCursor ? point.cursor.y : 0);
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

/**
 * Faithful port of laper.ai `nS` (Waves) — vertical line grid, Perlin idle motion,
 * mouse velocity push with spring physics. Canvas backing store = CSS px (no DPR).
 */
export function WavesBackground({
  className = "",
  style,
  lineColor = LAPER_WAVES_DEFAULTS.lineColor,
  backgroundColor = LAPER_WAVES_DEFAULTS.backgroundColor,
  waveSpeedX = LAPER_WAVES_DEFAULTS.waveSpeedX,
  waveSpeedY = LAPER_WAVES_DEFAULTS.waveSpeedY,
  waveAmpX = LAPER_WAVES_DEFAULTS.waveAmpX,
  waveAmpY = LAPER_WAVES_DEFAULTS.waveAmpY,
  xGap = LAPER_WAVES_DEFAULTS.xGap,
  yGap = LAPER_WAVES_DEFAULTS.yGap,
  friction = LAPER_WAVES_DEFAULTS.friction,
  tension = LAPER_WAVES_DEFAULTS.tension,
  maxCursorMove = LAPER_WAVES_DEFAULTS.maxCursorMove,
  ...rest
}: WavesConfig & HTMLAttributes<HTMLDivElement>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boundsRef = useRef<Bounds>({ width: 0, height: 0, left: 0, top: 0 });
  const gridRef = useRef<GridPoint[][]>([]);
  const [noise] = useState(() => new PerlinNoise(Math.random()));
  const noiseRef = useRef(noise);
  const cursorRef = useRef<CursorState>({
    x: -10,
    y: 0,
    lx: 0,
    ly: 0,
    sx: 0,
    sy: 0,
    v: 0,
    vs: 0,
    a: 0,
    set: false,
  });
  const configRef = useRef<WavesRuntimeConfig>({
    ...LAPER_WAVES_DEFAULTS,
  });
  const rafRef = useRef(0);

  useEffect(() => {
    configRef.current = {
      lineColor,
      backgroundColor,
      waveSpeedX,
      waveSpeedY,
      waveAmpX,
      waveAmpY,
      xGap,
      yGap,
      friction,
      tension,
      maxCursorMove,
    };
  }, [
    lineColor,
    backgroundColor,
    waveSpeedX,
    waveSpeedY,
    waveAmpX,
    waveAmpY,
    xGap,
    yGap,
    friction,
    tension,
    maxCursorMove,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const measure = () => {
      const rect = root.getBoundingClientRect();
      boundsRef.current = {
        width: rect.width,
        height: rect.height,
        left: rect.left,
        top: rect.top,
      };
      canvas.width = boundsRef.current.width;
      canvas.height = boundsRef.current.height;
    };

    const buildGrid = () => {
      const { width, height } = boundsRef.current;
      const { xGap: gx, yGap: gy } = configRef.current;
      const gridW = width + 200;
      const gridH = height + 30;
      const cols = Math.ceil(gridW / gx);
      const rows = Math.ceil(gridH / gy);
      const offsetX = (width - gx * cols) / 2;
      const offsetY = (height - gy * rows) / 2;

      gridRef.current = Array.from({ length: cols + 1 }, (_, col) =>
        Array.from({ length: rows + 1 }, (_, row) => ({
          x: offsetX + gx * col,
          y: offsetY + gy * row,
          wave: { x: 0, y: 0 },
          cursor: { x: 0, y: 0, vx: 0, vy: 0 },
        })),
      );
    };

    const setPointer = (clientX: number, clientY: number) => {
      const c = cursorRef.current;
      const b = boundsRef.current;
      c.x = clientX - b.left;
      c.y = clientY - b.top;
      if (!c.set) {
        c.sx = c.x;
        c.sy = c.y;
        c.lx = c.x;
        c.ly = c.y;
        c.set = true;
      }
    };

    const onMove = (e: MouseEvent) => setPointer(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) setPointer(t.clientX, t.clientY);
    };

    const layout = () => {
      measure();
      buildGrid();
    };

    const updatePhysics = (time: number) => {
      const c = cursorRef.current;
      const cfg = configRef.current;
      const grid = gridRef.current;
      const noise = noiseRef.current;

      c.sx += 0.1 * (c.x - c.sx);
      c.sy += 0.1 * (c.y - c.sy);
      const dx = c.x - c.lx;
      const dy = c.y - c.ly;
      const dist = Math.hypot(dx, dy);
      c.v = dist;
      c.vs += 0.1 * (dist - c.vs);
      c.vs = Math.min(100, c.vs);
      c.lx = c.x;
      c.ly = c.y;
      c.a = Math.atan2(dy, dx);

      root.style.setProperty("--x", `${c.sx}px`);
      root.style.setProperty("--y", `${c.sy}px`);

      grid.forEach((column) => {
        column.forEach((point) => {
          const angle =
            12 *
            noise.perlin2(
              0.002 * (point.x + time * cfg.waveSpeedX),
              0.0015 * (point.y + time * cfg.waveSpeedY),
            );
          point.wave.x = Math.cos(angle) * cfg.waveAmpX;
          point.wave.y = Math.sin(angle) * cfg.waveAmpY;

          const toX = point.x - c.sx;
          const toY = point.y - c.sy;
          const len = Math.hypot(toX, toY);
          const influence = Math.max(175, c.vs);

          if (len < influence) {
            const falloff = 1 - len / influence;
            const push = Math.cos(len * 0.001) * falloff;
            point.cursor.vx +=
              Math.cos(c.a) * push * influence * c.vs * 65e-5;
            point.cursor.vy +=
              Math.sin(c.a) * push * influence * c.vs * 65e-5;
          }

          point.cursor.vx += (0 - point.cursor.x) * cfg.tension;
          point.cursor.vy += (0 - point.cursor.y) * cfg.tension;
          point.cursor.vx *= cfg.friction;
          point.cursor.vy *= cfg.friction;
          point.cursor.x += 2 * point.cursor.vx;
          point.cursor.y += 2 * point.cursor.vy;
          point.cursor.x = Math.min(
            cfg.maxCursorMove,
            Math.max(-cfg.maxCursorMove, point.cursor.x),
          );
          point.cursor.y = Math.min(
            cfg.maxCursorMove,
            Math.max(-cfg.maxCursorMove, point.cursor.y),
          );
        });
      });
    };

    const draw = () => {
      const { width, height } = boundsRef.current;
      const grid = gridRef.current;
      const cfg = configRef.current;

      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.strokeStyle = cfg.lineColor;

      grid.forEach((column) => {
        let current = projectPoint(column[0]!, false);
        ctx.moveTo(current.x, current.y);
        column.forEach((point, rowIndex) => {
          const isLast = rowIndex === column.length - 1;
          current = projectPoint(point, !isLast);
          const next = projectPoint(
            column[rowIndex + 1] ?? column[column.length - 1]!,
            !isLast,
          );
          ctx.lineTo(current.x, current.y);
          if (isLast) {
            ctx.moveTo(next.x, next.y);
          }
        });
      });

      ctx.stroke();
    };

    const tick = (time: number) => {
      updatePhysics(time);
      draw();
      rafRef.current = requestAnimationFrame(tick);
    };

    layout();
    rafRef.current = requestAnimationFrame(tick);
    window.addEventListener("resize", layout);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onTouch, { passive: false });

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", layout);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onTouch);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      {...rest}
      className={`absolute top-0 left-0 h-full w-full overflow-hidden ${className}`}
      style={{ backgroundColor, ...style }}
      aria-hidden
    >
      <div
        className="absolute top-0 left-0 rounded-full bg-foreground"
        style={
          {
            width: "0.5rem",
            height: "0.5rem",
            transform:
              "translate3d(calc(var(--x) - 50%), calc(var(--y) - 50%), 0)",
            willChange: "transform",
          } as CSSProperties
        }
      />
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ transform: "translateZ(0)", willChange: "contents" }}
      />
    </div>
  );
}
