"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

import { useLoroScriptSession } from "@/hooks/use-loro-script-session";

type ProjectScriptContextValue = ReturnType<typeof useLoroScriptSession>;

const ProjectScriptContext = createContext<ProjectScriptContextValue | null>(
  null,
);

export function ProjectScriptProvider({
  projectId,
  children,
}: {
  projectId: string;
  children: ReactNode;
}) {
  const value = useLoroScriptSession(projectId);
  return (
    <ProjectScriptContext.Provider value={value}>
      {children}
    </ProjectScriptContext.Provider>
  );
}

export function useProjectScript() {
  const ctx = useContext(ProjectScriptContext);
  if (!ctx) {
    throw new Error("useProjectScript must be used within ProjectScriptProvider");
  }
  return ctx;
}
