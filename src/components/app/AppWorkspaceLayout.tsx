"use client";

import { AppShell } from "@/components/app/AppShell";
import {
  installRuntimePublicEnv,
  type LaperPublicEnv,
} from "@/lib/app-storage/runtime-env";

export function AppWorkspaceLayout({
  children,
  publicEnv,
}: {
  children: React.ReactNode;
  publicEnv: LaperPublicEnv;
}) {
  installRuntimePublicEnv(publicEnv);

  return <AppShell>{children}</AppShell>;
}
