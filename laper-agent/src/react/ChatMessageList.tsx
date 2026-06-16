"use client";

import type { UIMessage } from "ai";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

import {
  ToolCallBubble,
  isTextPart,
  isToolPart,
  resolveToolName,
  toolInputFromPart,
} from "./ToolCallBubble";
import { useDelayedThinking } from "./use-delayed-thinking";

function partRecord(part: unknown): Record<string, unknown> | null {
  return part && typeof part === "object" ? (part as Record<string, unknown>) : null;
}

function messageText(message: UIMessage): string {
  return (message.parts ?? [])
    .filter(isTextPart)
    .map((part) => part.text ?? "")
    .join("")
    .trim();
}

function UserBubble({ text }: { text: string }) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <div className="flex w-full flex-col items-end gap-2">
      <motion.div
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
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 0.8, 0.36, 1] }}
      >
        {text}
      </motion.div>
    </div>
  );
}

function AssistantTextBubble({ text }: { text: string }) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.div
      className="flex w-full flex-col items-start gap-1"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 0.8, 0.36, 1] }}
    >
      <p className="max-w-[95%] text-[15px] leading-relaxed whitespace-pre-wrap break-words text-foreground [overflow-wrap:anywhere]">
        {text}
      </p>
    </motion.div>
  );
}

type ChatMessageListProps = {
  messages: UIMessage[];
  status: string;
  isBusy: boolean;
  errorNode?: ReactNode;
  thinkingNode: ReactNode;
  welcomeNode?: ReactNode;
  bootNode?: ReactNode;
};

export function ChatMessageList({
  messages,
  status,
  isBusy,
  errorNode,
  thinkingNode,
  welcomeNode,
  bootNode,
}: ChatMessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const showThinking = useDelayedThinking(isBusy);

  const visibleMessages = messages.filter((message) => {
    if (message.role === "system") return false;
    if (message.role === "user") return messageText(message).length > 0;
    const parts = message.parts ?? [];
    return parts.some((part) => isTextPart(part) || isToolPart(part));
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [visibleMessages, isBusy, status, showThinking]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const scroll = () => {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    };
    window.addEventListener("ai-panel:opened", scroll);
    return () => window.removeEventListener("ai-panel:opened", scroll);
  }, []);

  if (bootNode) {
    return (
      <div className="chat-panel-soft-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="flex flex-col gap-4 px-4 py-4">{bootNode}</div>
      </div>
    );
  }

  if (
    visibleMessages.length === 0 &&
    status !== "submitted" &&
    status !== "streaming" &&
    status !== "error"
  ) {
    return (
      <div className="chat-panel-soft-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {welcomeNode}
      </div>
    );
  }

  return (
    <div className="chat-panel-soft-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
      <div className="flex min-h-full flex-col gap-4 px-4 py-4">
        {visibleMessages.map((message) => {
          if (message.role === "user") {
            return <UserBubble key={message.id} text={messageText(message)} />;
          }

          const parts = message.parts ?? [];
          return (
            <div key={message.id} className="flex w-full flex-col gap-2">
              {parts.map((part, partIndex) => {
                if (isTextPart(part) && part.text) {
                  return (
                    <AssistantTextBubble
                      key={`${message.id}-text-${partIndex}`}
                      text={part.text}
                    />
                  );
                }
                const record = partRecord(part);
                if (!record || !isToolPart(record)) return null;
                return (
                  <ToolCallBubble
                    key={`${message.id}-tool-${partIndex}`}
                    toolName={resolveToolName(record)}
                    input={toolInputFromPart(record)}
                    state={String(record.state ?? "input-streaming")}
                  />
                );
              })}
            </div>
          );
        })}

        <AnimatePresence>{showThinking ? thinkingNode : null}</AnimatePresence>
        {status === "error" ? errorNode : null}
        <div ref={endRef} />
      </div>
    </div>
  );
}
