import { ScreenplayEditor } from "@/components/app/ScreenplayEditor";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProjectEditorPage({ params }: Props) {
  const { id } = await params;
  return <ScreenplayEditor projectId={id} />;
}
