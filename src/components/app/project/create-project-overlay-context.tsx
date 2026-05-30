"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import {
  ProjectScriptLoadingOverlay,
  type ProjectScriptLoadingPhase,
} from "@/components/app/project/ProjectScriptLoadingOverlay";

type CreateProjectOverlayContextValue = {
  phase: ProjectScriptLoadingPhase | null;
  setPhase: (phase: ProjectScriptLoadingPhase | null) => void;
};

const CreateProjectOverlayContext =
  createContext<CreateProjectOverlayContextValue | null>(null);

export function CreateProjectOverlayProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [phase, setPhaseState] = useState<ProjectScriptLoadingPhase | null>(
    null,
  );

  const setPhase = useCallback((next: ProjectScriptLoadingPhase | null) => {
    setPhaseState(next);
  }, []);

  const value = useMemo(
    () => ({ phase, setPhase }),
    [phase, setPhase],
  );

  return (
    <CreateProjectOverlayContext.Provider value={value}>
      {children}
      <CreateProjectOverlayHost />
    </CreateProjectOverlayContext.Provider>
  );
}

function CreateProjectOverlayHost() {
  const ctx = useContext(CreateProjectOverlayContext);
  if (!ctx?.phase || typeof document === "undefined") return null;

  return createPortal(
    <ProjectScriptLoadingOverlay phase={ctx.phase} />,
    document.body,
  );
}

export function useCreateProjectOverlay() {
  const ctx = useContext(CreateProjectOverlayContext);
  if (!ctx) {
    throw new Error(
      "useCreateProjectOverlay must be used within CreateProjectOverlayProvider",
    );
  }
  return ctx;
}
