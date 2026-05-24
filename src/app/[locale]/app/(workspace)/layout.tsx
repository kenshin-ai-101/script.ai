import { AppWorkspaceLayout } from "@/components/app/AppWorkspaceLayout";
import { getPublicEnv } from "@/components/app/PublicEnvBootstrap";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppWorkspaceLayout publicEnv={getPublicEnv()}>
      {children}
    </AppWorkspaceLayout>
  );
}
