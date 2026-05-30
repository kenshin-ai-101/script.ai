"use client";

import { useCallback, useMemo, useState } from "react";
import { Check, ChevronDown, Copy, Loader2 } from "lucide-react";
import type { ReactNode } from "react";

import { ProjectCollabAccessModal } from "@/components/app/project/collab/ProjectCollabAccessModal";
import { useProjectCollab } from "@/hooks/use-project-collab";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  buildCollabShareUrl,
  CollabAccessModes,
  type CollabAccessMode,
  type CollabMember,
  type CollabMemberRole,
} from "@/lib/laper-api";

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

function formatMemberCount(template: string, count: number) {
  return template.replace(/\{\{count\}\}/g, String(count));
}

function CollabShareLink({ projectId }: { projectId: string }) {
  const { dict } = useDictionary();
  const c = dict.collab;
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(
    () => (projectId ? buildCollabShareUrl(projectId) : ""),
    [projectId],
  );

  const displayUrl = useMemo(() => {
    if (!shareUrl) return "";
    try {
      const url = new URL(shareUrl);
      return `${url.host}${url.pathname.replace(/\/$/, "")}`;
    } catch {
      return shareUrl;
    }
  }, [shareUrl]);

  const onCopy = useCallback(async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* copyFailed — no toast dependency in app */
    }
  }, [shareUrl]);

  if (!shareUrl) return null;

  return (
    <button
      type="button"
      onClick={() => void onCopy()}
      aria-label={c.copyLink}
      className="group flex w-full items-center gap-2.5 rounded-full border border-border bg-background px-3 py-2 shadow-sm transition-colors hover:bg-accent/50"
    >
      <span className="min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground">
        {displayUrl}
      </span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2} />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-70 group-hover:opacity-100" />
      )}
    </button>
  );
}

function CollabPermissionsRow({
  accessMode,
  onOpenConfig,
}: {
  accessMode: CollabAccessMode;
  onOpenConfig: () => void;
}) {
  const { dict } = useDictionary();
  const c = dict.collab;

  const labels: Record<
    CollabAccessMode,
    { primary: string; secondary: string }
  > = {
    [CollabAccessModes.AnyoneCanView]: {
      primary: c.anyoneWithLink,
      secondary: c.canView,
    },
    [CollabAccessModes.AnyoneCanEdit]: {
      primary: c.anyoneWithLink,
      secondary: c.canEdit,
    },
    [CollabAccessModes.InvitedOnly]: {
      primary: c.invitedOnly,
      secondary: c.membersOnly,
    },
  };

  const label = labels[accessMode] ?? labels[CollabAccessModes.AnyoneCanView];

  return (
    <button
      type="button"
      onClick={onOpenConfig}
      className="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 transition-colors hover:bg-accent/40"
    >
      <span className="text-sm text-foreground">{label.primary}</span>
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <span>{label.secondary}</span>
        <ChevronDown className="h-3 w-3" />
      </span>
    </button>
  );
}

function CollabMemberAvatar({
  member,
  size = 32,
}: {
  member: CollabMember;
  size?: number;
}) {
  const label =
    member.nickname ||
    member.email ||
    member.user_id.slice(0, 8);
  const initial = label.slice(0, 2).toUpperCase();

  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground"
      style={{ width: size, height: size }}
    >
      {initial}
    </span>
  );
}

function roleLabel(role: CollabMemberRole, dict: ReturnType<typeof useDictionary>["dict"]) {
  if (role === "ADMIN" || role === "EDITOR") return dict.collab.canEdit;
  return dict.collab.canView;
}

function CollabMemberRow({
  member,
  isOwnerViewer,
  onUpdateRole,
  onRemove,
}: {
  member: CollabMember;
  isOwnerViewer: boolean;
  onUpdateRole: (userId: string, role: CollabMemberRole) => Promise<void>;
  onRemove: (userId: string) => Promise<void>;
}) {
  const { dict } = useDictionary();
  const c = dict.collab;
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const displayName =
    member.nickname ||
    member.email ||
    member.user_id.slice(0, 8);

  const setRole = async (role: CollabMemberRole) => {
    if (!isOwnerViewer || busy || role === member.role) return;
    setBusy(true);
    try {
      await onUpdateRole(member.user_id, role);
    } finally {
      setBusy(false);
      setMenuOpen(false);
    }
  };

  const remove = async () => {
    if (!isOwnerViewer || busy) return;
    setBusy(true);
    try {
      await onRemove(member.user_id);
    } finally {
      setBusy(false);
      setMenuOpen(false);
    }
  };

  return (
    <div className="relative flex items-center gap-3 py-2">
      <CollabMemberAvatar member={member} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {displayName}
        </p>
        {member.nickname && member.email ? (
          <p className="truncate text-xs text-muted-foreground">
            {member.email}
          </p>
        ) : null}
      </div>
      {member.is_owner ? (
        <span className="text-xs text-muted-foreground">{c.owner}</span>
      ) : isOwnerViewer ? (
        <div className="relative">
          <button
            type="button"
            disabled={busy}
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-xs text-foreground hover:bg-accent/60"
          >
            <span>{roleLabel(member.role, dict)}</span>
            <ChevronDown className="h-3 w-3" />
          </button>
          {menuOpen ? (
            <>
              <button
                type="button"
                className="fixed inset-0 z-10 cursor-default"
                aria-label={dict.app.modals.close}
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-[calc(100%+4px)] z-20 min-w-[160px] overflow-hidden rounded-lg border border-border bg-background py-1 shadow-lg">
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
                  onClick={() => void setRole("VIEWER")}
                >
                  {c.canView}
                </button>
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
                  onClick={() => void setRole("EDITOR")}
                >
                  {c.canEdit}
                </button>
                <div className="my-1 border-t border-border/50" />
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-accent"
                  onClick={() => void remove()}
                >
                  {c.removeMember}
                </button>
              </div>
            </>
          ) : null}
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">
          {roleLabel(member.role, dict)}
        </span>
      )}
    </div>
  );
}

type ProjectCollabPanelProps = {
  projectId: string;
};

/** Production `ha` — collaboration panel (share link, permissions, members). */
export function ProjectCollabPanel({ projectId }: ProjectCollabPanelProps) {
  const { dict } = useDictionary();
  const c = dict.collab;
  const {
    state,
    loading,
    refresh,
    updateMemberRole,
    removeMember,
    visibleMembers,
    apiEnabled,
  } = useProjectCollab(projectId);

  const [accessModalOpen, setAccessModalOpen] = useState(false);

  if (!apiEnabled) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        {c.readOnly}
      </div>
    );
  }

  if (loading && !state) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!state) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        {c.readOnly}
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5 py-3">
        <CollabSection title={c.shareLink}>
          <CollabShareLink projectId={projectId} />
        </CollabSection>

        <CollabSection title={c.permissions}>
          <CollabPermissionsRow
            accessMode={state.access_mode}
            onOpenConfig={() => setAccessModalOpen(true)}
          />
        </CollabSection>

        <CollabSection
          title={c.projectMembers}
          accessory={
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatMemberCount(c.memberCount, visibleMembers.length)}
            </span>
          }
        >
          <div className="divide-y divide-border/50">
            {visibleMembers.map((member) => (
              <CollabMemberRow
                key={member.user_id}
                member={member}
                isOwnerViewer={state.is_owner}
                onUpdateRole={updateMemberRole}
                onRemove={removeMember}
              />
            ))}
          </div>
        </CollabSection>
      </div>

      {accessModalOpen ? (
        <ProjectCollabAccessModal
          projectId={projectId}
          accessMode={state.access_mode}
          viewerCanExport={state.viewer_can_export}
          isOwner={state.is_owner}
          onClose={() => setAccessModalOpen(false)}
          onChanged={refresh}
        />
      ) : null}
    </>
  );
}
