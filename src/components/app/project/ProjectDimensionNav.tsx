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

type ProjectDimensionNavProps = {
  projectId: string;
  episodeId: string;
  activeDimension: ProjectDimensionId;
};

/** Production `qn` — vertical dimension links inside the project sidebar. */
export function ProjectDimensionNav({
  projectId,
  episodeId,
  activeDimension,
}: ProjectDimensionNavProps) {
  const { dict, locale } = useDictionary();
  const pathname = usePathname();
  const p = dict.app.project;

  return (
    <div className="flex flex-col space-y-1">
      {PROJECT_DIMENSIONS.map(({ id, icon: Icon }) => {
        const href = localePath(
          locale,
          projectDimensionPath(projectId, id, episodeId),
        );
        const active =
          activeDimension === id ||
          pathname === href ||
          pathname.startsWith(`${href}/`);

        return (
          <Link
            key={id}
            href={href}
            suppressHydrationWarning
            className={[
              "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-base transition-colors",
              active
                ? "bg-sidebar-accent text-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/80 hover:text-foreground",
            ].join(" ")}
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
            <span className="min-w-0 flex-1 select-none whitespace-nowrap">
              {p.dimensions[id]}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
