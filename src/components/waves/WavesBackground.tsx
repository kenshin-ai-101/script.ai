"use client";

import {
  useEffect,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
} from "react";
import { PerlinNoise } from "./PerlinNoise";

/** laper.ai landing `IDt` */
export const LAPER_WAVES_DEFAULTS = {
  /** Canvas 2D cannot parse CSS color-mix; matches light theme on laper.ai */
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

function project(
  p: GridPoint,
  includeCursor: boolean,
): { x: number; y: number } {
  const x = p.x + p.wave.x + (includeCursor ? p.cursor.x : 0);
  const y = p.y + p.wave.y + (includeCursor ? p.cursor.y : 0);
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

export function WavesBackground({
  className = "",
  style,
  ...config
}: WavesConfig & HTMLAttributes<HTMLDivElement>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boundsRef = useRef({ width: 0, height: 0, left: 0, top: 0 });
  const gridRef = useRef<GridPoint[][]>([]);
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
  const noiseRef = useRef(new PerlinNoise(Math.random()));
  const configRef = useRef({ ...LAPER_WAVES_DEFAULTS, ...config });
  const rafRef = useRef(0);

  useEffect(() => {
    configRef.current = { ...LAPER_WAVES_DEFAULTS, ...config };
  }, [config]);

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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const buildGrid = () => {
      const { width, height } = boundsRef.current;
      const { xGap, yGap } = configRef.current;
      const gridW = width + 200;
      const gridH = height + 30;
      const cols = Math.ceil(gridW / xGap);
      const rows = Math.ceil(gridH / yGap);
      const offsetX = (width - xGap * cols) / 2;
      const offsetY = (height - yGap * rows) / 2;

      gridRef.current = Array.from({ length: cols + 1 }, (_, col) =>
        Array.from({ length: rows + 1 }, (_, row) => ({
          x: offsetX + xGap * col,
          y: offsetY + yGap * row,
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

    const tick = (time: number) => {
      const c = cursorRef.current;
      const cfg = configRef.current;
      const grid = gridRef.current;
      const rootEl = rootRef.current;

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

      if (rootEl) {
        rootEl.style.setProperty("--x", `${c.sx}px`);
        rootEl.style.setProperty("--y", `${c.sy}px`);
      }

      const noise = noiseRef.current;
      grid.forEach((column) => {
        column.forEach((point) => {
          const angle =
            noise.perlin2(
              0.002 * (point.x + time * cfg.waveSpeedX),
              0.0015 * (point.y + time * cfg.waveSpeedY),
            ) * 12;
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
              Math.cos(c.a) * push * influence * c.vs * 0.000065;
            point.cursor.vy +=
              Math.sin(c.a) * push * influence * c.vs * 0.000065;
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

      const { width, height } = boundsRef.current;
      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.strokeStyle = cfg.lineColor;
      ctx.lineWidth = 1;

      grid.forEach((column) => {
        let from = project(column[0]!, false);
        ctx.moveTo(from.x, from.y);
        column.forEach((point, rowIndex) => {
          const isLast = rowIndex === column.length - 1;
          const current = project(point, !isLast);
          const next = project(
            column[rowIndex + 1] ?? column[column.length - 1]!,
            !isLast,
          );
          ctx.lineTo(current.x, current.y);
          if (isLast) ctx.moveTo(next.x, next.y);
        });
      });

      ctx.stroke();
      rafRef.current = requestAnimationFrame(tick);
    };

    layout();
    rafRef.current = requestAnimationFrame(tick);
    window.addEventListener("resize", layout);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onTouch, { passive: true });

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
      className={`absolute top-0 left-0 h-full w-full overflow-hidden ${className}`}
      style={{
        backgroundColor: config.backgroundColor ?? LAPER_WAVES_DEFAULTS.backgroundColor,
        ...style,
      }}
      aria-hidden
    >
      <div
        className="absolute top-0 left-0 h-2 w-2 rounded-full bg-foreground/80 opacity-60 mix-blend-multiply"
        style={
          {
            transform:
              "translate3d(calc(var(--x) - 50%), calc(var(--y) - 50%), 0)",
            willChange: "transform",
            "--x": "50%",
            "--y": "50%",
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
