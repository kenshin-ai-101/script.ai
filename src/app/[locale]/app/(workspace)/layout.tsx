import { AppWorkspaceLayout } from "@/components/app/AppWorkspaceLayout";
import { PublicEnvBootstrap } from "@/components/app/PublicEnvBootstrap";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PublicEnvBootstrap />
      <AppWorkspaceLayout>{children}</AppWorkspaceLayout>
    </>
  );
}
