"use client";

import {
  Suspense,
  useCallback,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
} from "react";
import { motion } from "framer-motion";
import { PrismaticBurst } from "@/components/ui/prismatic/PrismaticBurstLazy";

type Variant =
  | "primary"
  | "secondary"
  | "ghost"
  | "outline"
  | "foreground"
  | "prismatic";

type Size = "small" | "medium" | "large";

const GLOW: Record<string, string> = {
  primary: "color-mix(in srgb, var(--primary) 30%, transparent)",
  prismatic: "color-mix(in srgb, var(--primary) 40%, transparent)",
  foreground: "color-mix(in srgb, var(--foreground) 25%, transparent)",
};

const VARIANT_CLASS: Record<Variant, string> = {
  primary:
    "bg-primary/90 text-primary-foreground border border-primary/30 backdrop-blur-xl",
  secondary:
    "bg-background text-foreground border border-border shadow-sm hover:bg-accent",
  ghost: "border-0 bg-transparent text-foreground shadow-none hover:bg-accent",
  outline:
    "border border-border bg-transparent text-foreground shadow-none hover:border-primary hover:text-primary",
  foreground:
    "border-0 bg-foreground text-background hover:bg-foreground/90",
  prismatic: "border-0 text-white",
};

const SIZE_CLASS: Record<Size, string> = {
  small: "h-7 gap-1.5 px-3 text-sm font-medium",
  medium: "h-8 gap-2 px-4 text-base font-medium",
  large: "h-9 gap-2 px-4 text-base font-medium xl:h-10 xl:px-5",
};

const INTERACTIVE: Variant[] = ["primary", "prismatic", "foreground"];

function HoverGlow({
  active,
  glow,
  x,
  y,
}: {
  active: boolean;
  glow: string;
  x: number;
  y: number;
}) {
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-2xl"
      animate={{
        opacity: active ? [0, 0.28, 0] : 0,
        scale: active ? [1, 1.3, 1.55] : 1,
      }}
      transition={{
        duration: 1.2,
        repeat: active ? Infinity : 0,
        ease: "easeOut",
      }}
      style={{
        background: `radial-gradient(circle at ${x}% ${y}%, ${glow}, transparent 70%)`,
      }}
    />
  );
}

function PrismaticLayers({
  active,
  x,
  y,
  loading,
}: {
  active: boolean;
  x: number;
  y: number;
  loading?: boolean;
}) {
  return (
    <>
      <span
        aria-hidden
        className="absolute inset-0 rounded-2xl"
        style={{
          background:
            "linear-gradient(135deg, var(--primary) 0%, var(--tech-green-dark) 50%, var(--tech-green) 100%)",
        }}
      />
      {!loading && (
        <span
          aria-hidden
          className="absolute inset-0 overflow-hidden rounded-2xl"
          style={{
            transform: "translateZ(0)",
            backfaceVisibility: "hidden",
            contain: "strict",
            filter: "blur(6px)",
          }}
        >
          <Suspense fallback={null}>
            <PrismaticBurst
              mouse={[x / 100, y / 100]}
              performanceMode="high"
            />
          </Suspense>
        </span>
      )}
      <HoverGlow active={active} glow={GLOW.prismatic} x={50} y={50} />
    </>
  );
}

function PrimaryLayers({
  active,
  x,
  y,
}: {
  active: boolean;
  x: number;
  y: number;
}) {
  return <HoverGlow active={active} glow={GLOW.primary} x={x} y={y} />;
}

function ForegroundLayers({
  active,
  x,
  y,
}: {
  active: boolean;
  x: number;
  y: number;
}) {
  return <HoverGlow active={active} glow={GLOW.foreground} x={x} y={y} />;
}

export function Button({
  variant = "primary",
  size = "medium",
  className = "",
  children,
  disabled,
  loading,
  style,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const [mouse, setMouse] = useState({ x: 50, y: 50 });

  const interactive = INTERACTIVE.includes(variant) && !disabled && !loading;
  const isPrismatic = variant === "prismatic";
  const isPrimary = variant === "primary";
  const isForeground = variant === "foreground";

  const trackMouse = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (!interactive) return;
      const rect = e.currentTarget.getBoundingClientRect();
      setMouse({
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
      });
    },
    [interactive],
  );

  const shadowColor =
    variant === "prismatic" ? GLOW.prismatic : variant === "primary" ? GLOW.primary : GLOW.foreground;

  const motionProps =
    interactive && (isPrimary || isPrismatic || isForeground)
      ? {
          whileHover: {
            scale: 1.02,
            boxShadow: `0 4px 16px ${shadowColor}`,
          },
          whileTap: { scale: 0.98 },
          transition: { type: "spring" as const, stiffness: 400, damping: 20 },
        }
      : {};

  const layers = isPrismatic ? (
    <PrismaticLayers
      active={hovered}
      x={mouse.x}
      y={mouse.y}
      loading={loading}
    />
  ) : isPrimary ? (
    <PrimaryLayers active={hovered} x={mouse.x} y={mouse.y} />
  ) : isForeground ? (
    <ForegroundLayers active={hovered} x={mouse.x} y={mouse.y} />
  ) : null;

  return (
    <motion.button
      type="button"
      disabled={disabled || loading}
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-2xl whitespace-nowrap transition-[background-color,box-shadow,transform,color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${className}`}
      style={style}
      onMouseMove={trackMouse}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setMouse({ x: 50, y: 50 });
      }}
      {...motionProps}
      {...(props as object)}
    >
      {loading && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl"
        >
          <span className="laper-button-shine block h-full w-full" />
        </span>
      )}
      {layers}
      <span className="relative z-30">{children}</span>
    </motion.button>
  );
}
