"use client";

import { useMemo, useRef, useEffect } from "react";

import {
  ScreenwritingAgentProvider,
  ScreenwritingChatPanel,
  useScreenwritingAgent,
  type ScreenwritingAgentLabels,
} from "@laper/agent/react";

import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import { notifyChatUsageChanged } from "@/lib/chat-usage-events";
import { consumeCreateProjectStartKick } from "@/lib/create-project-copilot-kickoff";
import { syncScenesFromPlate } from "@/lib/laper-loro";

function agentLabelsFromDict(dict: {
  app: {
    project: {
      toolPanel: {
        agentTitle: string;
        agentWelcome: string;
        agentWelcomeLine1: string;
        agentWelcomeLine2: string;
        agentWelcomeLine3: string;
        agentPlaceholder: string;
        agentModelDefault: string;
        agentClose: string;
        agentNewChat: string;
        agentSignIn: string;
        agentLoading: string;
        agentError: string;
        agentSend: string;
        agentStop: string;
        agentSessionTitle: string;
        agentSessionUntitled: string;
        agentSessionUnitMsg: string;
        agentSessionEmpty: string;
        agentSessionDelete: string;
        agentSessionConfirmDelete: string;
        agentSessionRenameHint: string;
        agentSessionRelativeNow: string;
        agentSessionRelativeMinAgo: string;
        agentSessionRelativeHrAgo: string;
        agentSessionRelativeDayAgo: string;
        agentSessionClose: string;
        agentToolReadScriptFull: string;
        agentToolReadScriptOutline: string;
        agentToolReadEntitiesProject: string;
        agentToolReadEntitiesBeats: string;
        agentToolEditScript: string;
        agentToolEditEntities: string;
        agentToolEditProjectMeta: string;
        agentToolEditCharacters: string;
        agentToolEditLocations: string;
        agentToolEditBeats: string;
        agentToolEditScenes: string;
        agentToolReadEntitiesCharacters: string;
        agentToolReadEntitiesLocations: string;
        agentAttachFiles: string;
        agentQuotaExceeded: string;
      };
    };
  };
}): ScreenwritingAgentLabels {
  const tp = dict.app.project.toolPanel;
  return {
    title: tp.agentTitle,
    welcome: tp.agentWelcome,
    welcomeLine1: tp.agentWelcomeLine1,
    welcomeLine2: tp.agentWelcomeLine2,
    welcomeLine3: tp.agentWelcomeLine3,
    placeholder: tp.agentPlaceholder,
    modelDefault: tp.agentModelDefault,
    close: tp.agentClose,
    newChat: tp.agentNewChat,
    signIn: tp.agentSignIn,
    loading: tp.agentLoading,
    error: tp.agentError,
    send: tp.agentSend,
    stop: tp.agentStop,
    sessionTitle: tp.agentSessionTitle,
    sessionUntitled: tp.agentSessionUntitled,
    sessionUnitMsg: tp.agentSessionUnitMsg,
    sessionEmpty: tp.agentSessionEmpty,
    sessionDelete: tp.agentSessionDelete,
    sessionConfirmDelete: tp.agentSessionConfirmDelete,
    sessionRenameHint: tp.agentSessionRenameHint,
    sessionRelativeNow: tp.agentSessionRelativeNow,
    sessionRelativeMinAgo: tp.agentSessionRelativeMinAgo,
    sessionRelativeHrAgo: tp.agentSessionRelativeHrAgo,
    sessionRelativeDayAgo: tp.agentSessionRelativeDayAgo,
    sessionClose: tp.agentSessionClose,
    toolReadScriptFull: tp.agentToolReadScriptFull,
    toolReadScriptOutline: tp.agentToolReadScriptOutline,
    toolReadEntitiesProject: tp.agentToolReadEntitiesProject,
    toolReadEntitiesBeats: tp.agentToolReadEntitiesBeats,
    toolEditScript: tp.agentToolEditScript,
    toolEditEntities: tp.agentToolEditEntities,
    toolEditProjectMeta: tp.agentToolEditProjectMeta,
    toolEditCharacters: tp.agentToolEditCharacters,
    toolEditLocations: tp.agentToolEditLocations,
    toolEditBeats: tp.agentToolEditBeats,
    toolEditScenes: tp.agentToolEditScenes,
    toolReadEntitiesCharacters: tp.agentToolReadEntitiesCharacters,
    toolReadEntitiesLocations: tp.agentToolReadEntitiesLocations,
    attachFiles: tp.agentAttachFiles,
    quotaExceeded: tp.agentQuotaExceeded,
  };
}

/** Chat panel body — requires ScreenwritingAgentProvider + ProjectScriptProvider. */
export function ScreenwritingAgentChatBody() {
  const { open, projectId } = useScreenwritingAgent();
  const {
    projectDoc,
    episodeId,
    plateValue,
    persist,
    commitPlate,
    selectedSceneNodeIndex,
  } = useProjectScript();

  const writePlate = useMemo(
    () =>
      async (nodes: Parameters<typeof commitPlate>[0]) => {
        let next = nodes;
        if (projectDoc) {
          next = syncScenesFromPlate(projectDoc, nodes, episodeId);
        }
        await commitPlate(next);
      },
    [projectDoc, episodeId, commitPlate],
  );

  const plateNodesLiveRef = useRef(plateValue ?? []);
  useEffect(() => {
    plateNodesLiveRef.current = plateValue ?? [];
  }, [plateValue]);

  const toolContext = useMemo(
    () => ({
      projectDoc,
      projectId,
      episodeId,
      plateNodes: plateValue ?? [],
      plateNodesLive: plateNodesLiveRef,
      persist,
      writePlate,
      selectedSceneNodeIndex,
    }),
    [
      projectDoc,
      projectId,
      episodeId,
      plateValue,
      persist,
      writePlate,
      selectedSceneNodeIndex,
    ],
  );

  if (!open) return null;

  return (
    <ScreenwritingChatPanel
      toolContext={toolContext}
      onChatUsageChanged={notifyChatUsageChanged}
      onInitialUserMessageSent={() => {
        consumeCreateProjectStartKick(projectId);
      }}
    />
  );
}

export function ScreenwritingAgentRoot({
  projectId,
  children,
}: {
  projectId: string;
  children: React.ReactNode;
}) {
  const { dict } = useDictionary();
  const labels = useMemo(() => agentLabelsFromDict(dict), [dict]);

  return (
    <ScreenwritingAgentProvider projectId={projectId} labels={labels}>
      {children}
    </ScreenwritingAgentProvider>
  );
}
