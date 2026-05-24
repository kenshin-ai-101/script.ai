"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

export type ProximityDotGridProps = {
  dotSize?: number;
  gap?: number;
  zoom?: number;
  baseColor?: string;
  activeColor?: string;
  proximity?: number;
  className?: string;
  style?: CSSProperties;
};

type Dot = { cx: number; cy: number };

type SizeState = { width: number; height: number; dpr: number };

function parseHexColor(hex: string) {
  const match = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!match) return { r: 0, g: 0, b: 0 };
  return {
    r: Number.parseInt(match[1], 16),
    g: Number.parseInt(match[2], 16),
    b: Number.parseInt(match[3], 16),
  };
}

function throttle(fn: (event: MouseEvent) => void, waitMs: number) {
  let last = 0;
  return (event: MouseEvent) => {
    const now = performance.now();
    if (now - last >= waitMs) {
      last = now;
      fn(event);
    }
  };
}

function useDarkMode() {
  const [isDark, setIsDark] = useState(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"),
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const sync = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

/** Production DotGrid — canvas dots with cursor proximity color blend. */
export const ProximityDotGrid = memo(function ProximityDotGrid({
  dotSize = 2.5,
  gap = 20,
  zoom = 1,
  baseColor = "#D1D5DB",
  activeColor = "#526c4b",
  proximity = 150,
  className = "",
  style,
}: ProximityDotGridProps) {
  const isDark = useDarkMode();
  const resolvedBaseColor = isDark ? "#52525a" : baseColor;

  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dotsRef = useRef<Dot[]>([]);
  const pointerRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  const sizeRef = useRef<SizeState>({ width: 0, height: 0, dpr: 1 });
  const dotPathRef = useRef<Path2D | null>(null);
  const proximityHighlightRef = useRef(true);
  const zoomFrameRef = useRef<number | null>(null);

  const baseRgb = useMemo(
    () => parseHexColor(resolvedBaseColor),
    [resolvedBaseColor],
  );
  const activeRgb = useMemo(() => parseHexColor(activeColor), [activeColor]);

  const drawStatic = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = sizeRef.current;
    ctx.clearRect(0, 0, width, height);

    const dotPath = dotPathRef.current;
    if (!dotPath) return;

    ctx.fillStyle = resolvedBaseColor;
    for (const dot of dotsRef.current) {
      ctx.save();
      ctx.translate(dot.cx, dot.cy);
      ctx.fill(dotPath);
      ctx.restore();
    }
  }, [resolvedBaseColor]);

  const buildGrid = useCallback(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const { width, height } = host.getBoundingClientRect();
    if (width <= 0 || height <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    }

    sizeRef.current = { width, height, dpr };

    const scale = Math.min(2, Math.max(0.35, zoomRef.current));
    let gapScaled = gap * scale;
    const dotDiameter = Math.max(1, dotSize * scale);
    let step = dotDiameter + gapScaled;

    let cols = Math.floor((width + gapScaled) / step);
    let rows = Math.floor((height + gapScaled) / step);
    let total = cols * rows;

    if (total > 5000) {
      gapScaled *= Math.sqrt(total / 5000);
      step = dotDiameter + gapScaled;
      cols = Math.floor((width + gapScaled) / step);
      rows = Math.floor((height + gapScaled) / step);
    }

    const offsetX = (width - (step * cols - gapScaled)) / 2 + dotDiameter / 2;
    const offsetY = (height - (step * rows - gapScaled)) / 2 + dotDiameter / 2;

    const dots: Dot[] = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        dots.push({
          cx: offsetX + col * step,
          cy: offsetY + row * step,
        });
      }
    }
    dotsRef.current = dots;

    if (typeof window !== "undefined" && window.Path2D) {
      const path = new Path2D();
      path.arc(0, 0, dotDiameter / 2, 0, Math.PI * 2);
      dotPathRef.current = path;
    } else {
      dotPathRef.current = null;
    }

    proximityHighlightRef.current =
      proximity > 0 && zoomRef.current >= 0.5 && dots.length <= 3500;
  }, [dotSize, gap, proximity]);

  useEffect(() => {
    zoomRef.current = zoom;
    if (zoomFrameRef.current) cancelAnimationFrame(zoomFrameRef.current);
    zoomFrameRef.current = requestAnimationFrame(() => {
      buildGrid();
      if (proximity <= 0) drawStatic();
    });
    return () => {
      if (zoomFrameRef.current) cancelAnimationFrame(zoomFrameRef.current);
    };
  }, [buildGrid, drawStatic, proximity, zoom]);

  useEffect(() => {
    const relayout = () => {
      buildGrid();
      if (proximity <= 0) drawStatic();
    };

    relayout();

    const host = hostRef.current;
    if (!host) return;

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(relayout)
        : null;

    if (observer) observer.observe(host);
    else window.addEventListener("resize", relayout);

    return () => {
      if (observer) observer.disconnect();
      else window.removeEventListener("resize", relayout);
    };
  }, [buildGrid, drawStatic, proximity]);

  useEffect(() => {
    if (proximity <= 0) return;

    let frame = 0;
    const proximitySq = proximity * proximity;

    const paint = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { width, height } = sizeRef.current;
      ctx.clearRect(0, 0, width, height);

      const dotPath = dotPathRef.current;
      if (!dotPath) return;

      const { x, y } = pointerRef.current;

      if (proximityHighlightRef.current) {
        for (const dot of dotsRef.current) {
          const dx = dot.cx - x;
          const dy = dot.cy - y;
          const distSq = dx * dx + dy * dy;

          let fill = resolvedBaseColor;
          if (distSq <= proximitySq) {
            const blend = 1 - Math.sqrt(distSq) / proximity;
            fill = `rgb(${Math.round(baseRgb.r + (activeRgb.r - baseRgb.r) * blend)},${Math.round(baseRgb.g + (activeRgb.g - baseRgb.g) * blend)},${Math.round(baseRgb.b + (activeRgb.b - baseRgb.b) * blend)})`;
          }

          ctx.save();
          ctx.translate(dot.cx, dot.cy);
          ctx.fillStyle = fill;
          ctx.fill(dotPath);
          ctx.restore();
        }
      } else {
        ctx.fillStyle = resolvedBaseColor;
        for (const dot of dotsRef.current) {
          ctx.save();
          ctx.translate(dot.cx, dot.cy);
          ctx.fill(dotPath);
          ctx.restore();
        }
      }

      frame = requestAnimationFrame(paint);
    };

    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [
    activeRgb.b,
    activeRgb.g,
    activeRgb.r,
    baseRgb.b,
    baseRgb.g,
    baseRgb.r,
    proximity,
    resolvedBaseColor,
  ]);

  useEffect(() => {
    if (proximity <= 0) return;

    const offscreen = { x: -10000, y: -10000 };

    const onMove = throttle((event: MouseEvent) => {
      const host = hostRef.current;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) {
        pointerRef.current = offscreen;
        return;
      }
      pointerRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
    }, 16);

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [proximity]);

  return (
    <section
      className={`relative h-full w-full ${className}`.trim()}
      style={style}
    >
      <div ref={hostRef} className="relative h-full w-full">
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </div>
    </section>
  );
});
