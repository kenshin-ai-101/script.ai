"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { LAPER_PRISMATIC_DEFAULTS } from "./constants";
import { createGradientTexture } from "./hexToRgb";
import {
  PRISMATIC_FRAGMENT_HIGH,
  PRISMATIC_FRAGMENT_NORMAL,
  PRISMATIC_VERTEX,
} from "./shaders";

export type PrismaticAnimationType = "rotate" | "rotate3d" | "hover";

export type PrismaticBurstProps = {
  className?: string;
  paused?: boolean;
  /** Normalized pointer position inside the button (0–1). */
  mouse?: [number, number];
  intensity?: number;
  speed?: number;
  animationType?: PrismaticAnimationType;
  colors?: string[];
  distort?: number;
  rayCount?: number;
  mixBlendMode?: React.CSSProperties["mixBlendMode"];
  performanceMode?: "normal" | "high";
  noiseAmount?: number;
};

const ANIM_TYPE: Record<PrismaticAnimationType, number> = {
  rotate: 0,
  rotate3d: 1,
  hover: 2,
};

export function PrismaticBurst({
  className = "",
  paused = false,
  mouse = [0.5, 0.5],
  intensity = LAPER_PRISMATIC_DEFAULTS.intensity,
  speed = LAPER_PRISMATIC_DEFAULTS.speed,
  animationType = LAPER_PRISMATIC_DEFAULTS.animationType,
  colors = LAPER_PRISMATIC_DEFAULTS.colors,
  distort = LAPER_PRISMATIC_DEFAULTS.distort,
  rayCount = LAPER_PRISMATIC_DEFAULTS.rayCount,
  mixBlendMode = LAPER_PRISMATIC_DEFAULTS.mixBlendMode,
  performanceMode = LAPER_PRISMATIC_DEFAULTS.performanceMode,
  noiseAmount = LAPER_PRISMATIC_DEFAULTS.noiseAmount,
}: PrismaticBurstProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseTargetRef = useRef<[number, number]>(mouse);
  const mouseSmoothRef = useRef<[number, number]>([0.5, 0.5]);
  const pausedRef = useRef(paused);
  const visibleRef = useRef(true);
  const uniformsRef = useRef<{
    uAnimType: { value: number };
    uIntensity: { value: number };
    uSpeed: { value: number };
    uDistort: { value: number };
    uRayCount: { value: number };
    uNoiseAmount: { value: number };
  } | null>(null);

  useEffect(() => {
    mouseTargetRef.current = mouse;
    pausedRef.current = paused;
  }, [mouse, paused]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    /** Match laper.ai OGL `Renderer({ dpr })` — not `devicePixelRatio * dpr`. */
    const pixelRatio = performanceMode === "high" ? 0.5 : 1;
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(pixelRatio);

    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    if (mixBlendMode && mixBlendMode !== "normal") {
      canvas.style.mixBlendMode = mixBlendMode;
    }
    container.appendChild(canvas);

    const gradientTexture = createGradientTexture(colors);
    const colorCount = Math.min(colors.length, 64);

    const uniforms = {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uIntensity: { value: intensity },
      uSpeed: { value: speed },
      uAnimType: { value: ANIM_TYPE[animationType] },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uColorCount: { value: colorCount },
      uDistort: { value: distort },
      uOffset: { value: new THREE.Vector2(0, 0) },
      uGradient: { value: gradientTexture },
      uNoiseAmount: { value: noiseAmount },
      uRayCount: { value: rayCount },
    };

    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: PRISMATIC_VERTEX,
      fragmentShader:
        performanceMode === "high"
          ? PRISMATIC_FRAGMENT_HIGH
          : PRISMATIC_FRAGMENT_NORMAL,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(mesh);

    uniformsRef.current = uniforms;

    const resize = () => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(
        renderer.domElement.width,
        renderer.domElement.height,
      );
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(resize)
        : null;
    resizeObserver?.observe(container);
    if (!resizeObserver) window.addEventListener("resize", resize);
    resize();

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visibleRef.current = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.01 },
          )
        : null;
    intersectionObserver?.observe(container);

    let raf = 0;
    let elapsed = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.max(0, (now - last) * 0.001);
      last = now;

      if (!pausedRef.current) elapsed += dt;

      if (visibleRef.current && !document.hidden) {
        const smooth = mouseSmoothRef.current;
        const target = mouseTargetRef.current;
        const blend = 1 - Math.exp(-dt / 0.02);
        smooth[0] += (target[0] - smooth[0]) * blend;
        smooth[1] += (target[1] - smooth[1]) * blend;
        uniforms.uMouse.value.set(smooth[0], smooth[1]);
        uniforms.uTime.value = elapsed;
        renderer.render(scene, camera);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener("resize", resize);
      intersectionObserver?.disconnect();
      try {
        container.removeChild(canvas);
      } catch {
        /* already removed */
      }
      material.dispose();
      mesh.geometry.dispose();
      gradientTexture.dispose();
      renderer.dispose();
      uniformsRef.current = null;
    };
  }, [
    animationType,
    colors,
    distort,
    intensity,
    mixBlendMode,
    noiseAmount,
    performanceMode,
    rayCount,
    speed,
  ]);

  useEffect(() => {
    const u = uniformsRef.current;
    if (!u) return;
    u.uAnimType.value = ANIM_TYPE[animationType];
    u.uIntensity.value = intensity;
    u.uSpeed.value = speed;
    u.uDistort.value = distort;
    u.uRayCount.value = rayCount;
    u.uNoiseAmount.value = noiseAmount;
  }, [animationType, distort, intensity, noiseAmount, rayCount, speed]);

  return (
    <div
      ref={containerRef}
      className={`h-full w-full ${className}`}
      aria-hidden
      style={{
        transform: "translateZ(0)",
        backfaceVisibility: "hidden",
        contain: "strict",
      }}
    />
  );
}
