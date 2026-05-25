"use client";

import { motion } from "framer-motion";

import { PrismaticBurst } from "@/components/ui/prismatic/PrismaticBurst";
import { LAPER_PRISMATIC_DEFAULTS } from "@/components/ui/prismatic/constants";

const PRISMATIC_GLOW =
  "color-mix(in srgb, var(--primary) 40%, transparent)";

const PRISMATIC_LAYER_STYLE = {
  transform: "translateZ(0)",
  backfaceVisibility: "hidden",
  contain: "strict",
} as const;

/** laper.ai `rx` / LiquidGlassEffect — prismatic shader + hover pulse */
function PrismaticHoverGlow({ active }: { active: boolean }) {
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[25] rounded-[inherit]"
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
        background: `radial-gradient(circle, ${PRISMATIC_GLOW}, transparent 70%)`,
      }}
    />
  );
}

export function PrismaticEffect({
  isLoading = false,
  isHovered,
  className = "",
}: {
  isLoading?: boolean;
  isHovered: boolean;
  className?: string;
}) {
  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`.trim()}>
      <span
        aria-hidden
        className="absolute inset-0 rounded-[inherit]"
        style={{
          background:
            "linear-gradient(135deg, var(--primary) 0%, var(--tech-green-dark) 50%, var(--tech-green) 100%)",
        }}
      />
      {!isLoading && (
        <span
          aria-hidden
          className="absolute inset-0 z-[10] overflow-hidden rounded-[inherit]"
          style={{ ...PRISMATIC_LAYER_STYLE, filter: "blur(6px)" }}
        >
          <PrismaticBurst
            {...LAPER_PRISMATIC_DEFAULTS}
            performanceMode="high"
          />
        </span>
      )}
      <PrismaticHoverGlow active={isHovered} />
    </div>
  );
}

export { PRISMATIC_GLOW };
