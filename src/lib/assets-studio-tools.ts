import type { LucideIcon } from "lucide-react";
import {
  Clapperboard,
  Film,
  Image,
  Mic2,
  Sparkles,
  Users,
  Video,
} from "lucide-react";

export type AssetsStudioCategory = "visual" | "video" | "audio";

export type AssetsStudioToolId =
  | "movie_poster"
  | "casting_poster"
  | "concept_trailer"
  | "scene_dramatization"
  | "director_roundtable"
  | "script_table_read";

export type AssetsStudioTool = {
  id: AssetsStudioToolId;
  category: AssetsStudioCategory;
  icon: LucideIcon;
  nameKey: AssetsStudioToolId;
};

export const ASSETS_STUDIO_TOOLS: AssetsStudioTool[] = [
  {
    id: "movie_poster",
    category: "visual",
    icon: Image,
    nameKey: "movie_poster",
  },
  {
    id: "casting_poster",
    category: "visual",
    icon: Users,
    nameKey: "casting_poster",
  },
  {
    id: "concept_trailer",
    category: "video",
    icon: Film,
    nameKey: "concept_trailer",
  },
  {
    id: "scene_dramatization",
    category: "video",
    icon: Clapperboard,
    nameKey: "scene_dramatization",
  },
  {
    id: "director_roundtable",
    category: "audio",
    icon: Mic2,
    nameKey: "director_roundtable",
  },
  {
    id: "script_table_read",
    category: "audio",
    icon: Video,
    nameKey: "script_table_read",
  },
];

export const ASSETS_STUDIO_CATEGORIES: AssetsStudioCategory[] = [
  "visual",
  "video",
  "audio",
];
