"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";

export type ProximityDotGridProps = {
  dotSize?: number;
  gap?: number;
  zoom?: number;
  baseColor?: string;
  activeColor?: string;
  proximity?: number;
  /** When set, pointer is tracked over this element (e.g. workspace overlay). */
  trackingRef?: RefObject<HTMLElement | null>;
  className?: string;
  style?: CSSProperties;
};

const OFFSCREEN_POINTER = { x: -10000, y: -10000 };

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

/** Legacy helper — kept so partial HMR bundles never hit ReferenceError. */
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
  trackingRef,
  className = "",
  style,
}: ProximityDotGridProps) {
  const isDark = useDarkMode();
  const resolvedBaseColor = isDark ? "#52525a" : baseColor;
  const proximityEnabled = proximity > 0;

  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dotsRef = useRef<Dot[]>([]);
  const pointerRef = useRef(OFFSCREEN_POINTER);
  const pointerInsideRef = useRef(false);
  const zoomRef = useRef(zoom);
  const sizeRef = useRef<SizeState>({ width: 0, height: 0, dpr: 1 });
  const dotPathRef = useRef<Path2D | null>(null);
  const zoomFrameRef = useRef<number | null>(null);
  const paintFrameRef = useRef<number | null>(null);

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
  }, [dotSize, gap]);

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

  const paintProximity = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = sizeRef.current;
    ctx.clearRect(0, 0, width, height);

    const dotPath = dotPathRef.current;
    if (!dotPath) return;

    if (!pointerInsideRef.current) {
      ctx.fillStyle = resolvedBaseColor;
      for (const dot of dotsRef.current) {
        ctx.save();
        ctx.translate(dot.cx, dot.cy);
        ctx.fill(dotPath);
        ctx.restore();
      }
      return;
    }

    const proximitySq = proximity * proximity;
    const { x, y } = pointerRef.current;
    const invProximity = 1 / proximity;

    for (const dot of dotsRef.current) {
      const dx = dot.cx - x;
      const dy = dot.cy - y;
      const distSq = dx * dx + dy * dy;

      let fill = resolvedBaseColor;
      if (distSq <= proximitySq) {
        const blend = 1 - Math.sqrt(distSq) * invProximity;
        fill = `rgb(${Math.round(baseRgb.r + (activeRgb.r - baseRgb.r) * blend)},${Math.round(baseRgb.g + (activeRgb.g - baseRgb.g) * blend)},${Math.round(baseRgb.b + (activeRgb.b - baseRgb.b) * blend)})`;
      }

      ctx.save();
      ctx.translate(dot.cx, dot.cy);
      ctx.fillStyle = fill;
      ctx.fill(dotPath);
      ctx.restore();
    }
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

  const schedulePaint = useCallback(() => {
    if (paintFrameRef.current !== null) return;
    paintFrameRef.current = requestAnimationFrame(() => {
      paintFrameRef.current = null;
      paintProximity();
      if (pointerInsideRef.current && proximityEnabled) {
        schedulePaint();
      }
    });
  }, [paintProximity, proximityEnabled]);

  useEffect(() => {
    if (!proximityEnabled) return;
    schedulePaint();
    return () => {
      if (paintFrameRef.current !== null) {
        cancelAnimationFrame(paintFrameRef.current);
        paintFrameRef.current = null;
      }
    };
  }, [paintProximity, proximityEnabled, schedulePaint]);

  useEffect(() => {
    if (!proximityEnabled) return;

    const resolveTarget = () => trackingRef?.current ?? hostRef.current;

    const onPointerMove = (event: PointerEvent) => {
      const target = resolveTarget();
      if (!target) return;
      const rect = target.getBoundingClientRect();
      pointerInsideRef.current = true;
      pointerRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      schedulePaint();
    };

    const onPointerLeave = () => {
      pointerInsideRef.current = false;
      pointerRef.current = OFFSCREEN_POINTER;
      schedulePaint();
    };

    const target = resolveTarget();
    if (!target) return;

    target.addEventListener("pointermove", onPointerMove, { passive: true });
    target.addEventListener("pointerleave", onPointerLeave);

    return () => {
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [proximityEnabled, schedulePaint, trackingRef]);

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
