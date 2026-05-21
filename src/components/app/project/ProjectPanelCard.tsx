"use client";

import type { CSSProperties, ReactNode } from "react";

type ProjectPanelCardProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/** Production `Ws` — rounded content surface inside ClassicProject. */
export function ProjectPanelCard({
  children,
  className = "",
  style,
}: ProjectPanelCardProps) {
  return (
    <div
      className={[
        "overflow-hidden rounded-2xl border border-border bg-background shadow-sm",
        className,
      ].join(" ")}
      style={style}
    >
      {children}
    </div>
  );
}
