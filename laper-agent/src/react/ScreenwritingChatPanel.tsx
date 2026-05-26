"use client";

import {
  ArrowUp,
  Check,
  ChevronRight,
  PanelLeft,
  Plus,
  Sparkles,
  Square,
} from "lucide-react";
import type { UIMessage } from "ai";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { ChatSessionDrawer } from "./ChatSessionDrawer";
import { useScreenwritingAgent } from "./context";
import { useChatSessions } from "./use-chat-sessions";
import { useScreenwritingChat } from "./use-screenwriting-chat";
import { getToolStatusLabelsFromMessage } from "./tool-status";
import { toolStatusLabelsFromAgentLabels } from "./tool-status-labels";
import type { ScreenplayToolContext } from "../tools";

const THINKING_FLOWERS = ["✾", "❀", "✿", "✁", "✃"];
const THINKING_DOTS = [".", "..", "...", "..", "."];
const THINKING_PHRASES = [
  "卡住了",
  "掰镜头",
  "抠像中",
  "擦胶片",
  "拉片子",
  "扒词儿",
  "走位中",
  "吊威亚",
  "压轴戏",
  "杀青前",
  "Rolling",
  "Martini Shot",
];

type ScreenwritingChatPanelProps = {
  toolContext: ScreenplayToolContext;
  onToolCallFinished?: (event: {
    toolName: string;
    input: unknown;
    output: unknown;
  }) => void | Promise<void>;
};

function ChatPanelHeader({
  title,
  newChatLabel,
  collapseLabel,
  moreLabel,
  onOpenDrawer,
  onNewChat,
  onCollapse,
}: {
  title: string;
  newChatLabel: string;
  collapseLabel: string;
  moreLabel: string;
  onOpenDrawer: () => void;
  onNewChat: () => void;
  onCollapse: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2">
      <button
        type="button"
        onClick={onOpenDrawer}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        aria-label={moreLabel}
        title={moreLabel}
      >
        <PanelLeft className="h-5 w-5" strokeWidth={1.75} />
      </button>
      <div className="min-w-0 flex-1">
        <span
          className="block truncate text-[15px] leading-relaxed text-foreground"
          title={title}
        >
          {title}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onNewChat}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label={newChatLabel}
          title={newChatLabel}
        >
          <Plus className="h-5 w-5" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onCollapse}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label={collapseLabel}
          title={collapseLabel}
        >
          <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}

function WelcomeEmpty({
  line1,
  line2,
  line3,
}: {
  line1: string;
  line2: string;
  line3: string;
}) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center px-6 text-center select-none"
      aria-hidden
    >
      <div className="relative mb-5 w-full max-w-[280px] overflow-hidden rounded-2xl shadow-[0_8px_28px_-12px_rgba(0,0,0,0.25)]">
        <div className="relative aspect-[36/9] w-full overflow-hidden rounded-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/chat_panel_placeholder_banner.webp"
            alt=""
            className="h-full w-full object-cover select-none"
            loading="lazy"
            decoding="async"
          />
          <div
            className="pointer-events-none absolute inset-0 rounded-2xl"
            style={{
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(0,0,0,0.08)",
            }}
            aria-hidden
          />
        </div>
      </div>
      <p className="text-[15px] font-medium leading-relaxed text-foreground">
        {line1}
      </p>
      <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
        {line2}
      </p>
      <p className="text-[14px] leading-relaxed text-muted-foreground">
        {line3}
      </p>
    </div>
  );
}

function ThinkingIndicator() {
  const flowerRef = useRef<HTMLSpanElement>(null);
  const phraseRef = useRef<HTMLSpanElement>(null);
  const dotsRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    let flowerIdx = 0;
    let dotsIdx = 0;
    let phraseIdx = Math.floor(Math.random() * THINKING_PHRASES.length);

    const flowerTimer = window.setInterval(() => {
      flowerIdx = (flowerIdx + 1) % THINKING_FLOWERS.length;
      if (flowerRef.current) {
        flowerRef.current.textContent = THINKING_FLOWERS[flowerIdx];
      }
    }, 150);

    const dotsTimer = window.setInterval(() => {
      dotsIdx = (dotsIdx + 1) % THINKING_DOTS.length;
      if (dotsRef.current) {
        dotsRef.current.textContent = THINKING_DOTS[dotsIdx];
      }
    }, 400);

    const rotatePhrase = () => {
      let next = Math.floor(Math.random() * THINKING_PHRASES.length);
      while (next === phraseIdx && THINKING_PHRASES.length > 1) {
        next = Math.floor(Math.random() * THINKING_PHRASES.length);
      }
      phraseIdx = next;
      if (phraseRef.current) {
        phraseRef.current.style.opacity = "0";
        window.setTimeout(() => {
          if (phraseRef.current) {
            phraseRef.current.textContent = THINKING_PHRASES[phraseIdx];
            phraseRef.current.style.opacity = "1";
          }
        }, 200);
      }
      const delay = 2000 + Math.random() * 4000;
      phraseTimeout = window.setTimeout(rotatePhrase, delay);
    };

    let phraseTimeout = window.setTimeout(
      rotatePhrase,
      2000 + Math.random() * 4000,
    );

    if (phraseRef.current) {
      phraseRef.current.textContent = THINKING_PHRASES[phraseIdx];
    }

    return () => {
      window.clearInterval(flowerTimer);
      window.clearInterval(dotsTimer);
      window.clearTimeout(phraseTimeout);
    };
  }, []);

  return (
    <div className="inline-flex items-center gap-2 py-2">
      <span
        ref={flowerRef}
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center text-xl leading-none text-tech-green"
      >
        {THINKING_FLOWERS[0]}
      </span>
      <span
        ref={phraseRef}
        className="thinking-shimmer-text text-base font-normal transition-opacity duration-200"
      >
        {THINKING_PHRASES[0]}
      </span>
      <span
        ref={dotsRef}
        className="inline-block w-6 text-left text-base font-normal text-tech-green"
      >
        {THINKING_DOTS[0]}
      </span>
    </div>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex w-full flex-col items-end gap-2">
      <div
        className={[
          "max-w-[85%] rounded-2xl px-3.5 py-2",
          "text-lg leading-relaxed whitespace-pre-wrap break-words",
          "border border-[color-mix(in_srgb,var(--primary)_10%,transparent)]",
          "shadow-[0_1px_1.5px_rgba(0,0,0,0.04),0_1px_0_0_rgba(255,255,255,0.6)_inset]",
        ].join(" ")}
        style={{
          backgroundColor: "color-mix(in srgb, var(--primary) 6%, transparent)",
          color: "var(--primary)",
        }}
      >
        {text}
      </div>
    </div>
  );
}

function ToolStatusChips({ labels }: { labels: string[] }) {
  if (labels.length === 0) return null;
  return (
    <div className="flex max-w-[95%] flex-wrap gap-2">
      {labels.map((label) => (
        <span
          key={label}
          className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/40 px-2.5 py-1 text-[13px] text-muted-foreground"
        >
          <Check
            className="h-3.5 w-3.5 shrink-0 text-tech-green"
            strokeWidth={2.5}
            aria-hidden
          />
          {label}
        </span>
      ))}
    </div>
  );
}

function AssistantMessage({
  message,
  text,
  toolStatusLabels,
}: {
  message: UIMessage;
  text: string;
  toolStatusLabels: ReturnType<typeof toolStatusLabelsFromAgentLabels>;
}) {
  const chips = getToolStatusLabelsFromMessage(message, toolStatusLabels);
  return (
    <div className="flex max-w-[95%] flex-col gap-2">
      {chips.length > 0 ? <ToolStatusChips labels={chips} /> : null}
      {text.trim().length > 0 ? (
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words text-foreground">
          {text}
        </p>
      ) : null}
    </div>
  );
}

function ChatComposer({
  placeholder,
  sendLabel,
  stopLabel,
  disabled,
  isBusy,
  onSend,
  onStop,
}: {
  placeholder: string;
  sendLabel: string;
  stopLabel: string;
  disabled: boolean;
  isBusy: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const canSend = draft.trim().length > 0;
  const active = focused || hovered || isBusy;

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const next = Math.min(Math.max(el.scrollHeight, 50), 100);
    el.style.height = `${next}px`;
  }, [draft]);

  const submit = useCallback(() => {
    const text = draft.trim();
    if (!text || isBusy || disabled) return;
    onSend(text);
    setDraft("");
  }, [draft, disabled, isBusy, onSend]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        submit();
      }
    },
    [submit],
  );

  const borderColor = active
    ? "color-mix(in srgb, var(--primary) 22%, var(--border))"
    : "var(--border)";

  const boxShadow = active
    ? `0 0.125rem 0.25rem 0 hsl(0 0% 0% / 0.05), 0 1px 2px -1px hsl(0 0% 0% / 0.05), 0 0 ${isBusy ? 8 : 4}px 0 color-mix(in srgb, var(--primary) ${isBusy ? 14 : 8}%, transparent)`
    : "0 0.125rem 0.25rem 0 hsl(0 0% 0% / 0.05), 0 1px 2px -1px hsl(0 0% 0% / 0.05)";

  return (
    <div className="shrink-0 p-3">
      <div
        className="relative overflow-hidden rounded-[20px] border bg-card transition-[border-color] duration-300"
        style={{ borderColor, boxShadow }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="relative px-4 pt-3">
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={placeholder}
            aria-label={placeholder}
            name="agent-chat-message"
            autoComplete="off"
            rows={2}
            disabled={disabled || isBusy}
            style={{ height: 50, maxHeight: 100 }}
            className="w-full resize-none overflow-y-auto bg-transparent text-[15px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none disabled:opacity-60"
          />
        </div>
        <div className="relative flex items-center justify-between px-3 pb-3 pt-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground opacity-40"
              aria-hidden
            >
              <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
          </div>
          <button
            type="button"
            onClick={isBusy ? onStop : submit}
            disabled={!isBusy && (!canSend || disabled)}
            aria-label={isBusy ? stopLabel : sendLabel}
            className={[
              "relative flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white",
              "transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              isBusy || (canSend && !disabled)
                ? "cursor-pointer hover:bg-primary/90"
                : "cursor-not-allowed opacity-50",
            ].join(" ")}
          >
            {isBusy ? (
              <Square className="h-3.5 w-3.5 fill-current" strokeWidth={0} />
            ) : (
              <ArrowUp className="h-4 w-4 text-white" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ScreenwritingChatPanel({
  toolContext,
  onToolCallFinished,
}: ScreenwritingChatPanelProps) {
  const {
    labels,
    setOpen,
    projectId,
    pendingInitialUserMessage,
    setPendingInitialUserMessage,
  } = useScreenwritingAgent();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [historyKey, setHistoryKey] = useState(0);

  const sessionsApi = useChatSessions(projectId, true);
  const {
    messages,
    booting,
    bootError,
    status,
    error,
    sendUserMessage,
    stop,
    getUiMessageText,
    historyReady,
  } = useScreenwritingChat({
    projectId,
    sessionId: sessionsApi.currentSessionId,
    enabled: !!sessionsApi.currentSessionId,
    toolContext,
    onToolCallFinished,
    historyKey,
  });

  const listRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const streamError = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role !== "assistant") continue;
      for (const part of m.parts) {
        if (!part || typeof part !== "object") continue;
        const p = part as Record<string, unknown>;
        if (p.type === "error") {
          const text = p.errorText ?? p.message;
          if (text) return String(text);
        }
      }
    }
    return null;
  }, [messages]);

  const isBusy = status === "submitted" || status === "streaming";
  const displayError =
    sessionsApi.error ??
    bootError ??
    streamError ??
    (error instanceof Error ? error.message : error ? String(error) : null);

  const headerTitle =
    sessionsApi.currentSession?.title?.trim() || labels.newChat;

  const toolStatusLabels = useMemo(
    () => toolStatusLabelsFromAgentLabels(labels),
    [labels],
  );

  const visibleMessages = useMemo(
    () =>
      messages.filter((m) => {
        if (m.role === "system") return false;
        if (m.role === "assistant") {
          const text = getUiMessageText(m).trim();
          const chips = getToolStatusLabelsFromMessage(m, toolStatusLabels);
          return text.length > 0 || chips.length > 0;
        }
        return getUiMessageText(m).trim().length > 0;
      }),
    [messages, getUiMessageText, toolStatusLabels],
  );

  const showWelcome =
    !sessionsApi.loading &&
    !booting &&
    visibleMessages.length === 0 &&
    !displayError &&
    !isBusy;

  const showThinking =
    isBusy &&
    (visibleMessages.length === 0 ||
      visibleMessages[visibleMessages.length - 1]?.role === "user");

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [visibleMessages.length, isBusy, displayError]);

  const initialPromptSentRef = useRef(false);

  useEffect(() => {
    const text = pendingInitialUserMessage?.trim();
    if (!text || initialPromptSentRef.current) return;
    if (
      sessionsApi.loading ||
      booting ||
      !historyReady ||
      !sessionsApi.currentSessionId ||
      isBusy
    ) {
      return;
    }
    if (visibleMessages.length > 0) {
      setPendingInitialUserMessage(null);
      return;
    }
    initialPromptSentRef.current = true;
    sendUserMessage(text);
    setPendingInitialUserMessage(null);
  }, [
    pendingInitialUserMessage,
    sessionsApi.loading,
    sessionsApi.currentSessionId,
    booting,
    historyReady,
    isBusy,
    visibleMessages.length,
    sendUserMessage,
    setPendingInitialUserMessage,
  ]);

  const onNewChat = useCallback(async () => {
    await sessionsApi.createSession();
    setHistoryKey((k) => k + 1);
  }, [sessionsApi]);

  const sessionDrawerLabels = useMemo(
    () => ({
      title: labels.sessionTitle,
      close: labels.sessionClose,
      newChat: labels.newChat,
      untitled: labels.sessionUntitled,
      unitMsg: labels.sessionUnitMsg,
      empty: labels.sessionEmpty,
      delete: labels.sessionDelete,
      confirmDelete: labels.sessionConfirmDelete,
      renameHint: labels.sessionRenameHint,
      relativeNow: labels.sessionRelativeNow,
      relativeMinAgo: labels.sessionRelativeMinAgo,
      relativeHrAgo: labels.sessionRelativeHrAgo,
      relativeDayAgo: labels.sessionRelativeDayAgo,
    }),
    [labels],
  );

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-3xl">
      {isBusy ? (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-0 overflow-hidden"
          style={{ height: "33.33%", opacity: 0.35 }}
          aria-hidden
        >
          <div
            className="h-full w-full"
            style={{
              background:
                "linear-gradient(to top, color-mix(in srgb, var(--primary) 12%, transparent), transparent 70%)",
            }}
          />
        </div>
      ) : null}

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <ChatPanelHeader
          title={headerTitle}
          newChatLabel={labels.newChat}
          collapseLabel={labels.close}
          moreLabel={labels.sessionTitle}
          onOpenDrawer={() => setDrawerOpen(true)}
          onNewChat={() => void onNewChat()}
          onCollapse={() => setOpen(false)}
        />

        <ChatSessionDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          sessions={sessionsApi.sessions}
          currentSessionId={sessionsApi.currentSessionId}
          labels={sessionDrawerLabels}
          onSelect={(id) => {
            sessionsApi.switchSession(id);
            setHistoryKey((k) => k + 1);
          }}
          onDelete={(id) => {
            void sessionsApi.removeSession(id).then(() => {
              setHistoryKey((k) => k + 1);
            });
          }}
          onRename={(id, title) => {
            void sessionsApi.renameSession(id, title);
          }}
          onNew={() => void onNewChat()}
        />

        <div
          ref={listRef}
          className="chat-panel-soft-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden"
        >
          {(sessionsApi.loading || booting) && !displayError ? (
            <div className="flex flex-col gap-4 px-4 py-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <ThinkingIndicator />
              </div>
            </div>
          ) : null}

          {displayError ? (
            <div className="flex flex-col gap-4 px-4 py-4">
              <div className="max-w-[90%] rounded-xl border border-destructive/30 bg-destructive/8 px-3 py-2.5">
                <span className="text-[15px] leading-relaxed text-destructive">
                  {displayError}
                </span>
              </div>
            </div>
          ) : null}

          {showWelcome ? (
            <div className="flex min-h-full flex-1 items-center justify-center py-6">
              <WelcomeEmpty
                line1={labels.welcomeLine1}
                line2={labels.welcomeLine2}
                line3={labels.welcomeLine3}
              />
            </div>
          ) : null}

          {!showWelcome && !booting && !sessionsApi.loading ? (
            <div className="flex min-h-full flex-col gap-4 px-4 py-4">
              {visibleMessages.map((m) => {
                const text = getUiMessageText(m);
                if (m.role === "user") {
                  return <UserBubble key={m.id} text={text} />;
                }
                return (
                  <AssistantMessage
                    key={m.id}
                    message={m}
                    text={text}
                    toolStatusLabels={toolStatusLabels}
                  />
                );
              })}
              {showThinking ? <ThinkingIndicator /> : null}
              <div ref={endRef} />
            </div>
          ) : null}
        </div>

        <ChatComposer
          placeholder={labels.placeholder}
          sendLabel={labels.send}
          stopLabel={labels.stop}
          disabled={
            sessionsApi.loading || booting || !!displayError || !sessionsApi.currentSessionId
          }
          isBusy={isBusy}
          onSend={sendUserMessage}
          onStop={() => stop()}
        />
      </div>
    </div>
  );
}
