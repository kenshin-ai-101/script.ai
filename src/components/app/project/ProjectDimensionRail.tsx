"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useDictionary } from "@/i18n/dictionary-context";
import { localePath } from "@/lib/paths";
import {
  PROJECT_DIMENSIONS,
  type ProjectDimensionId,
} from "@/lib/project-dimensions";
import { projectDimensionPath } from "@/lib/project-routes";

type ProjectDimensionRailProps = {
  projectId: string;
  episodeId: string;
  activeDimension: ProjectDimensionId;
};

/** Production ClassicProject dimension icon rail. */
export function ProjectDimensionRail({
  projectId,
  episodeId,
  activeDimension,
}: ProjectDimensionRailProps) {
  const { dict, locale } = useDictionary();
  const pathname = usePathname();
  const p = dict.app.project;

  return (
    <nav
      className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-border/50 bg-sidebar py-2"
      aria-label={p.dimensionsLabel}
    >
      {PROJECT_DIMENSIONS.map(({ id, icon: Icon }) => {
        const href = localePath(
          locale,
          projectDimensionPath(projectId, id, episodeId),
        );
        const active =
          activeDimension === id ||
          (pathname === href || pathname.startsWith(`${href}/`));

        return (
          <Link
            key={id}
            href={href}
            title={p.dimensions[id]}
            suppressHydrationWarning
            className={[
              "flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-200",
              active
                ? "bg-sidebar-accent text-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/80 hover:text-foreground",
            ].join(" ")}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </Link>
        );
      })}
    </nav>
  );
}
