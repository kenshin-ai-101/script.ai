import { ProjectWorkspaceLayout } from "@/components/app/project/ProjectWorkspaceLayout";

type Props = {
  children: React.ReactNode;
  params: Promise<{ id: string; episodeId: string }>;
};

export default async function ProjectEpisodeLayout({ children, params }: Props) {
  const { id, episodeId } = await params;
  return (
    <ProjectWorkspaceLayout projectId={id} episodeId={episodeId}>
      {children}
    </ProjectWorkspaceLayout>
  );
}
