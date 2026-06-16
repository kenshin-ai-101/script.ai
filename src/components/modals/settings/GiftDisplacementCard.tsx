"use client";

import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";

type GiftDisplacementCardProps = {
  width?: number;
  height?: number;
  image: string;
  baseFrequency?: number;
  numOctaves?: number;
  seed?: number;
  maxDisplacement?: number;
  movementBound?: number;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
  children?: ReactNode;
};

function lerp(from: number, to: number, amount: number) {
  return (1 - amount) * from + amount * to;
}

function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
) {
  return ((value - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
}

/** Production `wW` — SVG displacement + mouse parallax gift card. */
export function GiftDisplacementCard({
  width = 260,
  height = 360,
  image,
  baseFrequency = 0.012,
  numOctaves = 4,
  seed = 4,
  maxDisplacement = 350,
  movementBound = 45,
  onClick,
  ariaLabel,
  className = "",
  children,
}: GiftDisplacementCardProps) {
  const filterId = `gift-displace-${useId().replace(/:/g, "")}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const displacementRef = useRef<SVGFEDisplacementMapElement>(null);
  const mouseRef = useRef({
    x: typeof window !== "undefined" ? window.innerWidth / 2 : 0,
    y: typeof window !== "undefined" ? window.innerHeight / 2 : 0,
  });
  const prevMouseRef = useRef({ ...mouseRef.current });
  const viewportRef = useRef({
    width: typeof window !== "undefined" ? window.innerWidth : 1,
    height: typeof window !== "undefined" ? window.innerHeight : 1,
  });
  const transformsRef = useRef({
    x: 0,
    y: 0,
    rz: 0,
    displacementScale: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const onResize = () => {
      viewportRef.current = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
    };
    const onMouseMove = (event: MouseEvent) => {
      mouseRef.current = { x: event.clientX, y: event.clientY };
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("mousemove", onMouseMove);

    let frame = 0;
    const loop = () => {
      const { width: vw, height: vh } = viewportRef.current;
      const mouse = mouseRef.current;
      const state = transformsRef.current;

      let x = lerp(state.x, mapRange(mouse.x, 0, vw, -120, 120), 0.1);
      let y = lerp(state.y, mapRange(mouse.y, 0, vh, -120, 120), 0.1);
      const rz = lerp(state.rz, mapRange(mouse.x, 0, vw, -10, 10), 0.1);

      if (x > movementBound) x = movementBound + 0.2 * (x - movementBound);
      if (x < -movementBound) x = 0.2 * (x + movementBound) - movementBound;
      if (y > movementBound) y = movementBound + 0.2 * (y - movementBound);
      if (y < -movementBound) y = 0.2 * (y + movementBound) - movementBound;

      state.x = x;
      state.y = y;
      state.rz = rz;

      const speed = Math.hypot(
        prevMouseRef.current.x - mouse.x,
        prevMouseRef.current.y - mouse.y,
      );
      state.displacementScale = lerp(
        state.displacementScale,
        mapRange(speed, 0, 200, 0, maxDisplacement),
        0.06,
      );

      if (containerRef.current) {
        containerRef.current.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) rotate(${state.rz}deg)`;
      }
      displacementRef.current?.setAttribute(
        "scale",
        String(state.displacementScale),
      );

      prevMouseRef.current = { ...mouse };
      frame = window.requestAnimationFrame(loop);
    };

    frame = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [maxDisplacement, movementBound]);

  const interactive = Boolean(onClick);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      ref={containerRef}
      role={interactive ? "button" : undefined}
      aria-label={ariaLabel}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={`relative ${interactive ? "cursor-pointer" : ""} ${className}`}
      style={{ width: `${width}px`, height: `${height}px`, willChange: "transform" }}
    >
      <svg
        viewBox="-60 -75 720 900"
        preserveAspectRatio="xMidYMid slice"
        className="relative block h-full w-full [will-change:transform]"
        aria-hidden
      >
        <filter id={filterId}>
          <feTurbulence
            type="turbulence"
            baseFrequency={baseFrequency}
            numOctaves={numOctaves}
            seed={seed}
            stitchTiles="stitch"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            result="turbulence1"
          />
          <feDisplacementMap
            ref={displacementRef}
            in="SourceGraphic"
            in2="turbulence1"
            scale="0"
            xChannelSelector="R"
            yChannelSelector="B"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            result="displacementMap3"
          />
        </filter>
        <g>
          <image
            href={image}
            x="0"
            y="0"
            width="600"
            height="750"
            crossOrigin="anonymous"
            filter={`url(#${filterId})`}
            preserveAspectRatio="xMidYMid slice"
          />
        </g>
      </svg>
      {children ? (
        <div className="pointer-events-none absolute bottom-[1.2em] left-[1em] text-[2.5rem] font-black leading-[1.5em] tracking-[-0.5px] first-line:text-[6rem]">
          {children}
        </div>
      ) : null}
    </div>
  );
}
