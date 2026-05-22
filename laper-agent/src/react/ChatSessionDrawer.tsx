"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import type { ChatSessionSummary } from "../types";

function formatRelative(updatedAt: string, labels: SessionDrawerLabels): string {
  try {
    const diff = Date.now() - new Date(updatedAt).getTime();
    const minutes = Math.floor(diff / 60_000);
    if (minutes < 1) return labels.relativeNow;
    if (minutes < 60) return labels.relativeMinAgo.replace("{n}", String(minutes));
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return labels.relativeHrAgo.replace("{n}", String(hours));
    const days = Math.floor(hours / 24);
    if (days < 7) return labels.relativeDayAgo.replace("{n}", String(days));
    return new Date(updatedAt).toLocaleDateString();
  } catch {
    return "";
  }
}

export type SessionDrawerLabels = {
  title: string;
  close: string;
  newChat: string;
  untitled: string;
  unitMsg: string;
  empty: string;
  delete: string;
  confirmDelete: string;
  renameHint: string;
  relativeNow: string;
  relativeMinAgo: string;
  relativeHrAgo: string;
  relativeDayAgo: string;
};

type ChatSessionDrawerProps = {
  open: boolean;
  onClose: () => void;
  sessions: ChatSessionSummary[];
  currentSessionId: string | null;
  labels: SessionDrawerLabels;
  onSelect: (sessionId: string) => void;
  onDelete: (sessionId: string) => void;
  onRename: (sessionId: string, title: string) => void;
  onNew: () => void;
};

function SessionItem({
  session,
  isActive,
  labels,
  formatRelativeFn,
  onSelect,
  onDelete,
  onRename,
}: {
  session: ChatSessionSummary;
  isActive: boolean;
  labels: SessionDrawerLabels;
  formatRelativeFn: (iso: string) => string;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commitRename = useCallback(() => {
    const next = draft.trim();
    if (next && next !== (session.title || "")) {
      onRename(session.id, next);
    }
    setEditing(false);
  }, [draft, onRename, session.id, session.title]);

  const onDeleteClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (confirmDelete) {
        if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
        setConfirmDelete(false);
        onDelete(session.id);
        return;
      }
      setConfirmDelete(true);
      confirmTimerRef.current = setTimeout(() => {
        setConfirmDelete(false);
        confirmTimerRef.current = null;
      }, 3000);
    },
    [confirmDelete, onDelete, session.id],
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => !editing && onSelect(session.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !editing) onSelect(session.id);
      }}
      className={[
        "group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 transition-colors",
        isActive ? "bg-accent" : "hover:bg-accent/60",
      ].join(" ")}
    >
      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitRename();
              } else if (e.key === "Escape") {
                e.preventDefault();
                setEditing(false);
              }
            }}
            onBlur={commitRename}
            onClick={(e) => e.stopPropagation()}
            maxLength={64}
            className="w-full border-b border-primary/40 bg-transparent text-[15px] leading-relaxed text-foreground outline-none focus:border-primary"
          />
        ) : (
          <div
            className="truncate text-[15px] leading-relaxed text-foreground"
            title={labels.renameHint}
            onDoubleClick={(e) => {
              e.stopPropagation();
              setDraft(session.title || "");
              setEditing(true);
            }}
          >
            {session.title || labels.untitled}
          </div>
        )}
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span>
            {session.msg_count ?? 0} {labels.unitMsg}
          </span>
          <span>·</span>
          <span>{formatRelativeFn(session.updated_at)}</span>
        </div>
      </div>
      {!editing ? (
        <button
          type="button"
          onClick={onDeleteClick}
          className={[
            "text-xs transition-opacity",
            confirmDelete
              ? "font-medium text-destructive opacity-100"
              : "text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive",
          ].join(" ")}
          aria-label={confirmDelete ? labels.confirmDelete : labels.delete}
          title={confirmDelete ? labels.confirmDelete : labels.delete}
        >
          {confirmDelete ? (
            labels.confirmDelete
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
        </button>
      ) : null}
    </div>
  );
}

export function ChatSessionDrawer({
  open,
  onClose,
  sessions,
  currentSessionId,
  labels,
  onSelect,
  onDelete,
  onRename,
  onNew,
}: ChatSessionDrawerProps) {
  const formatRelativeFn = useCallback(
    (iso: string) => formatRelative(iso, labels),
    [labels],
  );

  if (!open) return null;

  return (
    <>
      <div
        className="absolute inset-0 z-20 bg-foreground/30"
        onClick={onClose}
        aria-hidden
      />
      <div className="absolute top-0 bottom-0 left-0 z-30 flex w-[85%] flex-col border-r border-border bg-card shadow-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2">
          <span className="text-[15px] font-semibold leading-relaxed text-foreground">
            {labels.title}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                void onNew();
                onClose();
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label={labels.newChat}
              title={labels.newChat}
            >
              <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label={labels.close}
              title={labels.close}
            >
              <X className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>
        <div className="chat-panel-soft-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          <div className="flex flex-col gap-1 px-2 py-2">
            {sessions.length === 0 ? (
              <div className="px-2 py-6 text-center text-xs text-muted-foreground">
                {labels.empty}
              </div>
            ) : null}
            {sessions.map((session) => (
              <SessionItem
                key={session.id}
                session={session}
                isActive={session.id === currentSessionId}
                labels={labels}
                formatRelativeFn={formatRelativeFn}
                onSelect={(id) => {
                  onSelect(id);
                  onClose();
                }}
                onDelete={onDelete}
                onRename={onRename}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
