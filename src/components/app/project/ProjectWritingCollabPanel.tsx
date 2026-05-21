"use client";

import type { ReactNode } from "react";

import { useDictionary } from "@/i18n/dictionary-context";
import { openSettingsHash } from "@/hooks/use-app-hash";

function CollabSection({
  title,
  accessory,
  children,
}: {
  title: string;
  accessory?: React.ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium tracking-wide text-muted-foreground/70 uppercase">
          {title}
        </span>
        {accessory}
      </div>
      {children}
    </div>
  );
}

/** Production `Xs` — collaboration tab in the writing tool panel. */
export function ProjectWritingCollabPanel() {
  const { dict } = useDictionary();
  const c = dict.app.project.collab;

  return (
    <div className="space-y-5 py-3">
      <CollabSection title={c.shareLink}>
        <p className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5 text-sm text-muted-foreground">
          {c.shareLinkHint}
        </p>
      </CollabSection>

      <CollabSection title={c.permissions}>
        <p className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5 text-sm text-muted-foreground">
          {c.permissionsHint}
        </p>
      </CollabSection>

      <CollabSection
        title={c.projectMembers}
        accessory={
          <span className="text-xs text-muted-foreground tabular-nums">
            {c.memberCount.replace("{count}", "1")}
          </span>
        }
      >
        <p className="text-sm text-muted-foreground">{dict.app.project.toolPanel.collabHint}</p>
        <button
          type="button"
          onClick={() => openSettingsHash("referrals")}
          className="text-sm font-medium text-[#1a4a35] hover:underline"
        >
          {dict.app.project.toolPanel.inviteCollaborators}
        </button>
      </CollabSection>
    </div>
  );
}
