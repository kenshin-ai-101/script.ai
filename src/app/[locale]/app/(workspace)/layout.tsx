import { AppWorkspaceLayout } from "@/components/app/AppWorkspaceLayout";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppWorkspaceLayout>{children}</AppWorkspaceLayout>;
}
