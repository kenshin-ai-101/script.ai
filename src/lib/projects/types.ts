export type ProjectListMode = "recents" | "projects" | "trash";

export type AppProject = {
  id: string;
  title: string;
  content: string;
  description: string | null;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number;
  deletedAt: number | null;
};
