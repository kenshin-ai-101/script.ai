"use client";

import { AppShell } from "@/components/app/AppShell";

export function AppWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
