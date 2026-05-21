import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Clapperboard,
  FileText,
  Film,
  LayoutGrid,
  MapPin,
  Package,
  Users,
} from "lucide-react";

export type ProjectDimensionId =
  | "script"
  | "beats"
  | "characters"
  | "props"
  | "locations"
  | "storyboard"
  | "scenes"
  | "assets";

export const DEFAULT_PROJECT_DIMENSION_ID: ProjectDimensionId = "script";

export type ProjectListTitleKey =
  | "scenes"
  | "beats"
  | "characters"
  | "props"
  | "locations"
  | "storyboard"
  | "assets";

export type ProjectDimensionConfig = {
  id: ProjectDimensionId;
  icon: LucideIcon;
  listTitleKey: ProjectListTitleKey;
};

/** Production ClassicProject dimension rail (cx). */
export const PROJECT_DIMENSIONS: ProjectDimensionConfig[] = [
  {
    id: "script",
    icon: FileText,
    listTitleKey: "scenes",
  },
  {
    id: "beats",
    icon: BarChart3,
    listTitleKey: "beats",
  },
  {
    id: "characters",
    icon: Users,
    listTitleKey: "characters",
  },
  {
    id: "props",
    icon: Package,
    listTitleKey: "props",
  },
  {
    id: "locations",
    icon: MapPin,
    listTitleKey: "locations",
  },
  {
    id: "storyboard",
    icon: Clapperboard,
    listTitleKey: "storyboard",
  },
  {
    id: "scenes",
    icon: Film,
    listTitleKey: "scenes",
  },
  {
    id: "assets",
    icon: LayoutGrid,
    listTitleKey: "assets",
  },
];

export function getProjectDimension(id: string) {
  return PROJECT_DIMENSIONS.find((d) => d.id === id) ?? PROJECT_DIMENSIONS[0];
}
