"use client";

import {
  useCallback,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
} from "react";
import { motion } from "framer-motion";
import { PrismaticBurst } from "@/components/ui/prismatic/PrismaticBurst";
import { LAPER_PRISMATIC_DEFAULTS } from "@/components/ui/prismatic/constants";

type Variant =
  | "primary"
  | "secondary"
  | "ghost"
  | "outline"
  | "foreground"
  | "prismatic";

type Size = "small" | "medium" | "large";

/** laper.ai `Fd` — hover glow mixes (from production LiquidGlassEffect / Button) */
const GLOW: Record<string, string> = {
  primary: "color-mix(in srgb, var(--primary) 30%, transparent)",
  prismatic: "color-mix(in srgb, var(--primary) 40%, transparent)",
  foreground: "color-mix(in srgb, var(--background) 35%, transparent)",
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

const INNER_GAP_CLASS: Record<Size, string> = {
  small: "gap-1.5",
  medium: "gap-2",
  large: "gap-2",
};

const INTERACTIVE: Variant[] = ["primary", "prismatic", "foreground"];

/** laper.ai LiquidGlassEffect / PrismaticEffect — opacity + scale pulse on hover */
function HoverGlow({
  active,
  glow,
}: {
  active: boolean;
  glow: string;
}) {
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[25] rounded-2xl"
      initial={false}
      animate={{
        opacity: active ? [0, 0.22, 0] : 0,
        scale: active ? [1, 1.3, 1.6] : 1,
      }}
      transition={{
        duration: 1.2,
        repeat: active ? Infinity : 0,
        ease: "easeOut",
      }}
      style={{
        background: `radial-gradient(circle, ${glow}, transparent 70%)`,
      }}
    />
  );
}

function PrismaticLayers({
  loading,
  hovered,
}: {
  loading?: boolean;
  hovered: boolean;
}) {
  return (
    <>
      <span
        aria-hidden
        className="absolute inset-0 z-0 rounded-2xl"
        style={{
          background:
            "linear-gradient(135deg, var(--primary) 0%, var(--tech-green-dark) 50%, var(--tech-green) 100%)",
        }}
      />
      {!loading && (
        <span
          aria-hidden
          className="absolute inset-0 z-[10] overflow-hidden rounded-2xl"
          style={{
            transform: "translateZ(0)",
            backfaceVisibility: "hidden",
            contain: "strict",
            filter: "blur(6px)",
          }}
        >
          <PrismaticBurst
            {...LAPER_PRISMATIC_DEFAULTS}
            performanceMode="high"
          />
        </span>
      )}
      <HoverGlow active={hovered} glow={GLOW.prismatic} />
    </>
  );
}

export function Button({
  variant = "primary",
  size = "medium",
  className = "",
  children,
  disabled,
  loading,
  style,
  onMouseEnter,
  onMouseLeave,
  onMouseMove,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  const interactive = INTERACTIVE.includes(variant) && !disabled && !loading;
  const isPrismatic = variant === "prismatic";
  const isPrimary = variant === "primary";
  const isForeground = variant === "foreground";
  const hasHoverFx = interactive && (isPrimary || isPrismatic || isForeground);

  const glowColor =
    isPrismatic
      ? GLOW.prismatic
      : isPrimary
        ? GLOW.primary
        : GLOW.foreground;

  const handleEnter = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (hasHoverFx) setHovered(true);
      onMouseEnter?.(e);
    },
    [hasHoverFx, onMouseEnter],
  );

  const handleLeave = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (hasHoverFx) setHovered(false);
      onMouseLeave?.(e);
    },
    [hasHoverFx, onMouseLeave],
  );

  const hoverShadow = isPrismatic
    ? GLOW.prismatic
    : isPrimary
      ? GLOW.primary
      : GLOW.foreground;

  const motionProps = hasHoverFx
    ? {
        whileHover: {
          scale: 1.02,
          boxShadow: `0 4px 16px ${hoverShadow}`,
        },
        whileTap: { scale: 0.98 },
        transition: { type: "spring" as const, stiffness: 400, damping: 20 },
      }
    : {};

  return (
    <motion.button
      type="button"
      disabled={disabled || loading}
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-2xl whitespace-nowrap transition-[background-color,box-shadow,transform,color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${className}`}
      style={style}
      {...motionProps}
      {...(props as object)}
      onMouseMove={onMouseMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {loading && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl"
        >
          <span className="laper-button-shine block h-full w-full" />
        </span>
      )}
      {isPrismatic && (
        <PrismaticLayers loading={loading} hovered={hovered} />
      )}
      {hasHoverFx && !isPrismatic && (
        <HoverGlow active={hovered} glow={glowColor} />
      )}
      <span
        className={`relative z-30 pointer-events-none inline-flex items-center justify-center ${INNER_GAP_CLASS[size]}`}
      >
        {children}
      </span>
    </motion.button>
  );
}
