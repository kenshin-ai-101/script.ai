"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { FluidSimulation } from "./FluidSimulation";

export function WebGLBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<FluidSimulation | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return;

    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    const sim = new FluidSimulation(canvas, {
      simResolution: isMobile ? 64 : 128,
      dyeResolution: isMobile ? 256 : 512,
      densityDissipation: 0.985,
      velocityDissipation: 0.99,
      curlStrength: 20,
      splatRadius: 0.003,
      splatForce: 0.45,
    });
    simRef.current = sim;
    sim.start();

    const onResize = () => sim.resize();
    window.addEventListener("resize", onResize);

    const cursor = cursorRef.current;
    let raf = 0;
    const updateCursor = () => {
      if (cursor && simRef.current) {
        const p = simRef.current.getPointer();
        cursor.style.setProperty("--x", `${p.x * 100}%`);
        cursor.style.setProperty("--y", `${p.y * 100}%`);
      }
      raf = requestAnimationFrame(updateCursor);
    };
    raf = requestAnimationFrame(updateCursor);

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      sim.dispose();
      simRef.current = null;
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ transform: "translateZ(0)", willChange: "contents" }}
      />
      <div
        ref={cursorRef}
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
      {/* Soft vignette so fluid fades at edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 40%, transparent 0%, var(--background) 72%)",
        }}
      />
    </div>
  );
}
