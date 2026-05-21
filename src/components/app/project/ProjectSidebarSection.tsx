"use client";

import type { ReactNode } from "react";

type ProjectSidebarSectionProps = {
  title?: ReactNode;
  titleDropdown?: ReactNode;
  children: ReactNode;
  noContentPadding?: boolean;
};

/** Production `_s` / SidebarSection. */
export function ProjectSidebarSection({
  title,
  titleDropdown,
  children,
  noContentPadding = false,
}: ProjectSidebarSectionProps) {
  const heading = titleDropdown ?? title;

  return (
    <div className="flex flex-col">
      {heading ? (
        <div className="flex items-center py-4 pl-4">{heading}</div>
      ) : null}
      <div
        className={
          noContentPadding ? "" : heading ? "pl-4" : "px-1"
        }
      >
        {children}
      </div>
    </div>
  );
}
