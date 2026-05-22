"use client";

import { Loader2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { ScreenwritingAgentChatBody } from "@/components/app/project/ScreenwritingAgentBridge";
import { useScreenwritingAgent } from "@laper/agent/react";

const FAB_COLLAPSED_WIDTH = 130;
const FAB_COLLAPSED_HEIGHT = 44;

function FabShaderBackground({
  isHovered,
  highlight,
}: {
  isHovered: boolean;
  highlight: { x: string; y: string };
}) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-3xl">
      <div
        className="absolute inset-0 rounded-3xl"
        style={{
          background:
            "linear-gradient(145deg, #1a4a35 0%, #2d6a4f 42%, #0fa958 100%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl transition-opacity duration-300"
        style={{
          opacity: isHovered ? 0.85 : 0.45,
          background: `radial-gradient(circle at ${highlight.x} ${highlight.y}, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.08) 35%, transparent 62%)`,
        }}
      />
    </div>
  );
}

function FabButtonContent({ busy }: { busy: boolean }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center gap-2">
      {busy ? (
        <Loader2 className="h-[18px] w-[18px] animate-spin text-white" />
      ) : (
        <Sparkles className="h-[18px] w-[18px] text-white" strokeWidth={1.75} />
      )}
      <span className="text-sm font-semibold text-white">Laper AI</span>
    </div>
  );
}

/** Production `Si` — fixed bottom-right FAB that expands into the chat panel. */
export function LaperAiFloatingFab({ busy = false }: { busy?: boolean }) {
  const { open, setOpen, toggleOpen } = useScreenwritingAgent();
  const [hovered, setHovered] = useState(false);
  const [highlight, setHighlight] = useState({ x: "50%", y: "50%" });
  const rootRef = useRef<HTMLDivElement>(null);

  const expandedSize = useMemo(() => {
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const height = Math.round(vh * (2 / 3));
    return {
      width: Math.round(0.5625 * height),
      height,
    };
  }, [open]);

  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (open) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      setHighlight({ x: `${x}%`, y: `${y}%` });
    },
    [open],
  );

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

  return (
    <motion.div
      ref={rootRef}
      className={[
        "fixed bottom-6 right-6 z-[100] overflow-hidden rounded-3xl",
        open ? "cursor-default" : "cursor-pointer",
      ].join(" ")}
      initial={false}
      animate={{
        width: open ? expandedSize.width : FAB_COLLAPSED_WIDTH,
        height: open ? expandedSize.height : FAB_COLLAPSED_HEIGHT,
      }}
      transition={{ type: "spring", stiffness: 280, damping: 28 }}
      onClick={() => {
        if (!open) setOpen(true);
      }}
      onMouseMove={onMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        boxShadow: open
          ? "0 0 0 1px var(--border), 0 25px 50px -12px rgba(0, 0, 0, 0.25)"
          : "0 4px 20px rgba(26, 74, 53, 0.4)",
      }}
    >
      {!open ? (
        <>
          <FabShaderBackground isHovered={hovered} highlight={highlight} />
          <FabButtonContent busy={busy} />
        </>
      ) : (
        <>
          <div className="absolute inset-0 rounded-3xl bg-card" />
          <motion.div
            className="absolute inset-0 z-10 flex flex-col overflow-hidden rounded-3xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.3 }}
          >
            <ScreenwritingAgentChatBody />
          </motion.div>
        </>
      )}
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
