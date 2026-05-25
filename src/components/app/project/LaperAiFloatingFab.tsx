"use client";

import { Loader2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";

import { ScreenwritingAgentChatBody } from "@/components/app/project/ScreenwritingAgentBridge";
import {
  PrismaticEffect,
  PRISMATIC_GLOW,
} from "@/components/ui/prismatic/PrismaticEffect";
import { useScreenwritingAgent } from "@laper/agent/react";

const FAB_COLLAPSED_WIDTH = 130;
const FAB_COLLAPSED_HEIGHT = 44;

function FabButtonContent({ busy, visible }: { busy: boolean; visible: boolean }) {
  if (!visible) return null;

  return (
    <motion.div
      className="absolute inset-0 z-10 flex items-center justify-center gap-2"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      {busy ? (
        <Loader2 className="h-[18px] w-[18px] animate-spin text-white" />
      ) : (
        <Sparkles className="h-[18px] w-[18px] text-white" strokeWidth={1.75} />
      )}
      <span className="text-sm font-semibold text-white">Laper AI</span>
    </motion.div>
  );
}

/** Production `Li` — fixed bottom-right FAB that expands into the chat panel. */
export function LaperAiFloatingFab({ busy = false }: { busy?: boolean }) {
  const { open, setOpen, toggleOpen } = useScreenwritingAgent();
  const [hovered, setHovered] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const expandedSize = useMemo(() => {
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const height = Math.round(vh * (2 / 3));
    return {
      width: Math.round(0.5625 * height),
      height,
    };
  }, [open]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.__laperAI = {
      openPanel: () => setOpen(true),
      closePanel: () => setOpen(false),
      toggle: toggleOpen,
    };
    return () => {
      delete window.__laperAI;
    };
  }, [setOpen, toggleOpen]);

  const collapsedMotion = useMemo(
    () =>
      !open
        ? {
            whileHover: {
              scale: 1.02,
              boxShadow: `0 4px 16px ${PRISMATIC_GLOW}`,
            },
            whileTap: { scale: 0.98 },
            transition: { type: "spring" as const, stiffness: 400, damping: 20 },
          }
        : {},
    [open],
  );

  return (
    <motion.div
      ref={rootRef}
      className="fixed bottom-6 right-6 z-[100] cursor-pointer overflow-hidden rounded-3xl"
      initial={false}
      animate={{
        width: open ? expandedSize.width : FAB_COLLAPSED_WIDTH,
        height: open ? expandedSize.height : FAB_COLLAPSED_HEIGHT,
      }}
      transition={{ type: "spring", stiffness: 280, damping: 28 }}
      onClick={() => {
        if (!open) setOpen(true);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        boxShadow: open
          ? "0 0 0 1px var(--border), 0 25px 50px -12px rgba(0, 0, 0, 0.25)"
          : "0 4px 20px rgba(26, 74, 53, 0.4)",
      }}
      {...collapsedMotion}
    >
      {!open ? (
        <PrismaticEffect isHovered={hovered} className="rounded-3xl" />
      ) : null}
      {open ? <div className="absolute inset-0 rounded-3xl bg-card" /> : null}
      <FabButtonContent busy={busy} visible={!open} />
      <div
        className="absolute inset-0"
        style={{
          visibility: open ? "visible" : "hidden",
          pointerEvents: open ? "auto" : "none",
        }}
        aria-hidden={!open}
      >
        {open ? (
          <motion.div
            className="absolute inset-0 z-10 flex flex-col overflow-hidden rounded-3xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.3 }}
          >
            <ScreenwritingAgentChatBody />
          </motion.div>
        ) : null}
      </div>
    </motion.div>
  );
}

declare global {
  interface Window {
    __laperAI?: {
      openPanel: () => void;
      closePanel: () => void;
      toggle: () => void;
    };
  }
}
