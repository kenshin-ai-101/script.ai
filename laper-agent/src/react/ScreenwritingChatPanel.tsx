"use client";

import {
  ArrowUp,
  Check,
  ChevronRight,
  Maximize2,
  PanelLeft,
  Plus,
  Sparkles,
  Square,
} from "lucide-react";
import type { UIMessage } from "ai";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { ChatSessionDrawer } from "./ChatSessionDrawer";
import { ChatPanelRainbowAurora } from "./ChatPanelRainbowAurora";
import { aiPanelStore, useAiPanelStore } from "./ai-panel-store";
import { useScreenwritingAgent } from "./context";
import { useChatSessions } from "./use-chat-sessions";
import { useScreenwritingChat } from "./use-screenwriting-chat";
import {
  getToolStatusEventsFromMessage,
  getToolStatusLabelsFromMessage,
  type ToolStatusEvent,
} from "./tool-status";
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
  /** Called after the post-create initial user message is dispatched. */
  onInitialUserMessageSent?: () => void;
  onChatUsageChanged?: () => void;
};

function ChatPanelHeader({
  title,
  newChatLabel,
  collapseLabel,
  moreLabel,
  dockLabel,
  onOpenDrawer,
  onNewChat,
  onCollapse,
  onToggleDock,
  onStartDrag,
}: {
  title: string;
  newChatLabel: string;
  collapseLabel: string;
  moreLabel: string;
  dockLabel: string;
  onOpenDrawer: () => void;
  onNewChat: () => void;
  onCollapse: () => void;
  onToggleDock: () => void;
  onStartDrag: (event: ReactPointerEvent<HTMLDivElement>) => void;
}) {
  return (
    <div
      className="flex shrink-0 cursor-grab select-none items-center gap-2 border-b border-border px-4 py-2 active:cursor-grabbing"
      onPointerDown={(event) => {
        const target = event.target as HTMLElement | null;
        if (
          target?.closest(
            "button,a,input,textarea,select,[role='button'],[data-laper-ai-no-drag]",
          )
        ) {
          return;
        }
        onStartDrag(event);
      }}
    >
      <button
        type="button"
        onClick={onOpenDrawer}
        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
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
          onClick={onToggleDock}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label={dockLabel}
          title={dockLabel}
          data-laper-ai-no-drag="true"
        >
          <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onNewChat}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label={newChatLabel}
          title={newChatLabel}
        >
          <Plus className="h-5 w-5" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onCollapse}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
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

function ToolStatusBubble({ event }: { event: ToolStatusEvent }) {
  return (
    <div className="flex w-full flex-col items-start">
      <div
        className={[
          "inline-flex max-w-[85%] items-center gap-2 rounded-2xl px-3.5 py-2",
          "border border-border/70 bg-muted/45 text-[15px] leading-relaxed text-muted-foreground",
          "shadow-[0_1px_1.5px_rgba(0,0,0,0.04),0_1px_0_0_rgba(255,255,255,0.55)_inset]",
        ].join(" ")}
      >
        <Check
          className="h-4 w-4 shrink-0 text-tech-green"
          strokeWidth={2.5}
          aria-hidden
        />
        <span className="break-words">{event.label}</span>
      </div>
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
  const statusEvents = getToolStatusEventsFromMessage(message, toolStatusLabels);
  return (
    <div className="flex max-w-[95%] flex-col gap-2">
      {statusEvents.map((event) => (
        <ToolStatusBubble key={event.id} event={event} />
      ))}
      {text.trim().length > 0 ? (
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words text-foreground">
          {text}
        </p>
      ) : null}
    </div>
  );
}

function hashString(value: string) {
  let hash = 5381;
  for (let i = 0; i < value.length; i++) {
    hash = (33 * hash) ^ value.charCodeAt(i);
  }
  return hash >>> 0;
}

function hashSeed(seed: number) {
  let next = seed >>> 0;
  if (next === 0) next = 2654435769;
  next ^= next << 13;
  next >>>= 0;
  next ^= next >>> 17;
  next >>>= 0;
  next ^= next << 5;
  return next >>> 0;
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
  onSend: (text: string, files: File[]) => void | Promise<void>;
  onStop: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const glowStrength = useMotionValue(0);

  const canSend = draft.trim().length > 0;
  const active = focused || hovered || isBusy;

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const next = Math.min(Math.max(el.scrollHeight, 50), 100);
    el.style.height = `${next}px`;
  }, [draft]);

  useEffect(() => {
    if (prefersReducedMotion) {
      glowStrength.set(active ? 0.7 : 0);
      return;
    }
    if (!active) {
      void animate(glowStrength, 0, { duration: 0.4, ease: "easeOut" });
      return;
    }

    let cancelled = false;
    let controls: ReturnType<typeof animate> | null = null;
    let seed = hashString(draft || "idle");

    const pulse = () => {
      if (cancelled) return;
      seed = hashSeed(seed);
      const target = 0.4 + (seed / 4294967295) * 0.6;
      controls = animate(glowStrength, target, {
        duration: 0.7,
        ease: "easeInOut",
      });
    };

    pulse();
    const intervalId = window.setInterval(pulse, 700);

    return () => {
      cancelled = true;
      controls?.stop();
      window.clearInterval(intervalId);
    };
  }, [active, draft, glowStrength, prefersReducedMotion]);

  const submit = useCallback(() => {
    const text = draft.trim();
    if (!text || isBusy || disabled) return;
    void Promise.resolve(onSend(text, [])).then(() => {
      setDraft("");
    });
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

  const boxShadow = useTransform(glowStrength, (value) => {
    const base =
      "0 0.125rem 0.25rem 0 hsl(0 0% 0% / 0.05), 0 1px 2px -1px hsl(0 0% 0% / 0.05)";
    if (value <= 0.001) return base;
    const mix = 0.14 * value;
    return `${base}, 0 0 ${(4 + 6 * value).toFixed(1)}px 0 color-mix(in srgb, var(--primary) ${(100 * mix).toFixed(1)}%, transparent)`;
  });

  return (
    <div className="shrink-0 p-3">
      <motion.div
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
      </motion.div>
    </div>
  );
}

export function ScreenwritingChatPanel({
  toolContext,
  onToolCallFinished,
  onInitialUserMessageSent,
  onChatUsageChanged,
}: ScreenwritingChatPanelProps) {
  const {
    labels,
    projectId,
    pendingInitialUserMessage,
    setPendingInitialUserMessage,
  } = useScreenwritingAgent();
  const panelMode = useAiPanelStore((s) => s.mode);
  const isDocked = panelMode === "docked";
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
    quotaExceededMessage: labels.quotaExceeded,
    onUsageChanged: onChatUsageChanged,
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

  const visibleActivityKey = useMemo(
    () =>
      visibleMessages
        .map((m) => {
          const statusCount = getToolStatusEventsFromMessage(
            m,
            toolStatusLabels,
          ).length;
          return `${m.id}:${m.parts.length}:${statusCount}:${getUiMessageText(m).length}`;
        })
        .join("|"),
    [visibleMessages, getUiMessageText, toolStatusLabels],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [visibleActivityKey, isBusy, displayError]);

  useEffect(() => {
    let chatStatus: "idle" | "submitted" | "streaming" | "ready" | "error" =
      "idle";
    if (bootError || (error && !isBusy)) {
      chatStatus = "error";
    } else if (status === "submitted") {
      chatStatus = "submitted";
    } else if (status === "streaming") {
      chatStatus = "streaming";
    } else if (historyReady) {
      chatStatus = "ready";
    }
    aiPanelStore.setChatStatus(chatStatus);
  }, [bootError, error, status, isBusy, historyReady]);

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
    onInitialUserMessageSent?.();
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
    onInitialUserMessageSent,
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
      <AnimatePresence>
        {isBusy ? (
          <motion.div
            key="chat-panel-aurora"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-0 overflow-hidden"
            style={{ height: "33.33%" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.55 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            aria-hidden
          >
            <ChatPanelRainbowAurora
              isActive
              intensity={2.4}
              amplitude={2.2}
              blend={3}
              fadeInTime={0.5}
              fadeOutTime={0.8}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <ChatPanelHeader
          title={headerTitle}
          newChatLabel={labels.newChat}
          collapseLabel={labels.close}
          moreLabel={labels.sessionTitle}
          dockLabel={isDocked ? "Float panel" : "Dock panel"}
          onOpenDrawer={() => setDrawerOpen(true)}
          onNewChat={() => void onNewChat()}
          onCollapse={() => aiPanelStore.collapse()}
          onToggleDock={() => aiPanelStore.toggleDock()}
          onStartDrag={(event) => aiPanelStore.startDrag(event)}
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
