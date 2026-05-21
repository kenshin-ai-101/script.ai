import { ProjectWorkspaceLayout } from "@/components/app/project/ProjectWorkspaceLayout";
import { resolveEpisodeIdFromPath } from "@/lib/project-routes";

type Props = {
  children: React.ReactNode;
  params: Promise<{ id: string; episodeId: string }>;
};

export default async function ProjectEpisodeLayout({ children, params }: Props) {
  const { id, episodeId } = await params;
  const resolvedEpisodeId = resolveEpisodeIdFromPath(episodeId);
  return (
    <ProjectWorkspaceLayout projectId={id} episodeId={resolvedEpisodeId}>
      {children}
    </ProjectWorkspaceLayout>
  );
}
