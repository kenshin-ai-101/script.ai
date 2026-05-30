"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAiPanelOpen } from "./ai-panel-store";

export type ScreenwritingAgentLabels = {
  title: string;
  welcome: string;
  welcomeLine1: string;
  welcomeLine2: string;
  welcomeLine3: string;
  placeholder: string;
  modelDefault: string;
  close: string;
  newChat: string;
  signIn: string;
  loading: string;
  error: string;
  send: string;
  stop: string;
  attachFiles: string;
  quotaExceeded: string;
  sessionTitle: string;
  sessionUntitled: string;
  sessionUnitMsg: string;
  sessionEmpty: string;
  sessionDelete: string;
  sessionConfirmDelete: string;
  sessionRenameHint: string;
  sessionRelativeNow: string;
  sessionRelativeMinAgo: string;
  sessionRelativeHrAgo: string;
  sessionRelativeDayAgo: string;
  sessionClose: string;
  /** Shown when a tool finishes (e.g. “已查阅剧本全文”). */
  toolReadScriptFull: string;
  toolReadScriptOutline: string;
  toolReadEntitiesProject: string;
  toolReadEntitiesBeats: string;
  toolEditScript: string;
  toolEditEntities: string;
  toolEditProjectMeta: string;
  toolEditCharacters: string;
  toolEditLocations: string;
  toolEditBeats: string;
  toolEditScenes: string;
  toolReadEntitiesCharacters: string;
  toolReadEntitiesLocations: string;
};

const defaultLabels: ScreenwritingAgentLabels = {
  title: "Screenwriting copilot",
  welcome: "Your screenwriting copilot is ready.",
  welcomeLine1: "Screenwriting copilot",
  welcomeLine2: "Ready when you are.",
  welcomeLine3: "Hand off formatting and busywork.",
  placeholder: "Ask about format, structure, or your script…",
  modelDefault: "DeepSeek",
  close: "Back",
  newChat: "New chat",
  signIn: "Sign in to use the copilot.",
  loading: "Connecting…",
  error: "Could not reach the chat service.",
  send: "Send",
  stop: "Stop",
  attachFiles: "Files",
  quotaExceeded:
    "Monthly chat limit reached. Upgrade your plan or wait until next month.",
  sessionTitle: "Conversations",
  sessionUntitled: "Untitled",
  sessionUnitMsg: "messages",
  sessionEmpty: "No conversations yet",
  sessionDelete: "Delete",
  sessionConfirmDelete: "Confirm",
  sessionRenameHint: "Double-click to rename",
  sessionRelativeNow: "Just now",
  sessionRelativeMinAgo: "{n}m ago",
  sessionRelativeHrAgo: "{n}h ago",
  sessionRelativeDayAgo: "{n}d ago",
  sessionClose: "Close",
  toolReadScriptFull: "Read full script",
  toolReadScriptOutline: "Read story outline",
  toolReadEntitiesProject: "Reviewed project entities",
  toolReadEntitiesBeats: "Reviewed beat list",
  toolEditScript: "Updated script",
  toolEditEntities: "Updated project entities",
  toolEditProjectMeta: "Updated project info",
  toolEditCharacters: "Created characters",
  toolEditLocations: "Created locations",
  toolEditBeats: "Updated beats",
  toolEditScenes: "Created scenes",
  toolReadEntitiesCharacters: "Reviewed characters",
  toolReadEntitiesLocations: "Reviewed locations",
};

type ScreenwritingAgentContextValue = {
  projectId: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  labels: ScreenwritingAgentLabels;
  /** First user message after「新建」with story prompt (consumed by chat panel). */
  pendingInitialUserMessage: string | null;
  setPendingInitialUserMessage: (message: string | null) => void;
};

const ScreenwritingAgentContext =
  createContext<ScreenwritingAgentContextValue | null>(null);

export function ScreenwritingAgentProvider({
  projectId,
  labels: labelsProp,
  children,
}: {
  projectId: string;
  labels?: Partial<ScreenwritingAgentLabels>;
  children: ReactNode;
}) {
  const { open, setOpen, toggleOpen } = useAiPanelOpen();
  const [pendingInitialUserMessage, setPendingInitialUserMessage] = useState<
    string | null
  >(null);
  const labels = useMemo(
    () => ({ ...defaultLabels, ...labelsProp }),
    [labelsProp],
  );

  const value = useMemo(
    () => ({
      projectId,
      open,
      setOpen,
      toggleOpen,
      labels,
      pendingInitialUserMessage,
      setPendingInitialUserMessage,
    }),
    [
      projectId,
      open,
      setOpen,
      toggleOpen,
      labels,
      pendingInitialUserMessage,
    ],
  );

  return (
    <ScreenwritingAgentContext.Provider value={value}>
      {children}
    </ScreenwritingAgentContext.Provider>
  );
}

export function useScreenwritingAgent() {
  const ctx = useContext(ScreenwritingAgentContext);
  if (!ctx) {
    throw new Error(
      "useScreenwritingAgent must be used within ScreenwritingAgentProvider",
    );
  }
  return ctx;
}
