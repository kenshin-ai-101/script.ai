"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";

import { ProximityDotGrid, type ProximityDotGridProps } from "@/components/ui/ProximityDotGrid";
import {
  PROJECT_CANVAS_DOT_GRID,
  PROJECT_CANVAS_DOT_GRID_BG,
} from "@/lib/project-dot-grid";

type DotGridWorkspaceProps = {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  contentStyle?: CSSProperties;
  backgroundColor?: string;
  grid?: Pick<
    ProximityDotGridProps,
    "dotSize" | "gap" | "zoom" | "baseColor" | "activeColor" | "proximity"
  >;
  zoom?: number;
  scroll?: boolean;
};

/** Viewport-fixed proximity dot grid with scrollable or clipped foreground. */
export function DotGridWorkspace({
  children,
  className = "relative min-h-0 flex-1 overflow-hidden",
  contentClassName = "",
  contentStyle,
  backgroundColor = PROJECT_CANVAS_DOT_GRID_BG,
  grid = PROJECT_CANVAS_DOT_GRID,
  zoom,
  scroll = true,
}: DotGridWorkspaceProps) {
  const resolvedZoom = zoom ?? grid.zoom ?? 1;
  const trackingRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={trackingRef} className={className}>
      <ProximityDotGrid
        trackingRef={trackingRef}
        className="absolute inset-0 z-0"
        style={{ backgroundColor }}
        {...grid}
        zoom={resolvedZoom}
      />
      <div
        className={[
          "absolute inset-0 z-10",
          scroll ? "overflow-auto" : "overflow-hidden",
          contentClassName,
        ]
          .filter(Boolean)
          .join(" ")}
        style={contentStyle}
      >
        {children}
      </div>
    </div>
  );
}
