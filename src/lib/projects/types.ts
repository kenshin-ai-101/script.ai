export type ProjectListMode = "recents" | "projects" | "trash";

export type ProjectVisibility = "private" | "public";

export type AppProject = {
  id: string;
  title: string;
  content: string;
  description: string | null;
  visibility: ProjectVisibility;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number;
  deletedAt: number | null;
};

export type ProjectSettingsPatch = {
  title: string;
  visibility: ProjectVisibility;
};
