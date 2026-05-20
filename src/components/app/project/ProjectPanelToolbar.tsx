"use client";

import type { ReactNode } from "react";

type ProjectPanelToolbarProps = {
  title: ReactNode;
  center?: ReactNode;
  actions?: ReactNode;
  noDivider?: boolean;
};

/** Production `P` toolbar — h-12, title left, centered controls, actions right. */
export function ProjectPanelToolbar({
  title,
  center,
  actions,
  noDivider = false,
}: ProjectPanelToolbarProps) {
  return (
    <div
      className={[
        "relative flex h-12 shrink-0 items-center px-4",
        noDivider ? "" : "border-b border-border",
      ].join(" ")}
      style={{ backgroundColor: "transparent" }}
    >
      <div className="shrink-0">
        {typeof title === "string" ? (
          <h3 className="m-0 text-base font-normal leading-none text-foreground">
            {title}
          </h3>
        ) : (
          title
        )}
      </div>
      {center ? (
        <div className="absolute left-1/2 -translate-x-1/2 transform">
          {center}
        </div>
      ) : null}
      {actions ? (
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
