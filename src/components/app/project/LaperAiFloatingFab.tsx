"use client";

import { Loader2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { ScreenwritingAgentChatBody } from "@/components/app/project/ScreenwritingAgentBridge";
import {
  PrismaticEffect,
  PRISMATIC_GLOW,
} from "@/components/ui/prismatic/PrismaticEffect";
import {
  aiPanelStore,
  computeAiPanelSize,
  isChatRuntimeBusy,
  useAiPanelStore,
} from "@laper/agent/react";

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
      <span className="text-sm font-semibold text-white">Script AI</span>
    </motion.div>
  );
}

/** Production `Hi` — draggable, resizable floating copilot shell. */
export function LaperAiFloatingFab() {
  const mode = useAiPanelStore((s) => s.mode);
  const dragOffset = useAiPanelStore((s) => s.dragOffset);
  const floatingSize = useAiPanelStore((s) => s.floatingSize);
  const isDragging = useAiPanelStore((s) => s.isDragging);
  const isResizing = useAiPanelStore((s) => s.isResizing);
  const chatStatus = useAiPanelStore((s) => s.chatStatus);

  const expanded = mode !== "collapsed";
  const docked = mode === "docked";
  const fabBusy = isChatRuntimeBusy(chatStatus);

  const [hovered, setHovered] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  }));
  const rootRef = useRef<HTMLDivElement>(null);
  const wasExpandedRef = useRef(expanded);
  const prevChatStatusRef = useRef(chatStatus);

  const panelSize = useMemo(
    () => computeAiPanelSize(mode, viewport, floatingSize),
    [mode, viewport, floatingSize],
  );

  useEffect(() => {
    const onResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.__laperAI = {
      openPanel: () => aiPanelStore.expand(),
      closePanel: () => aiPanelStore.collapse(),
      toggle: () => aiPanelStore.toggleMode(),
    };
    return () => {
      delete window.__laperAI;
    };
  }, []);

  useEffect(() => {
    const wasExpanded = wasExpandedRef.current;
    wasExpandedRef.current = expanded;
    if (!wasExpanded && expanded) {
      window.dispatchEvent(new CustomEvent("ai-panel:opened"));
    }
  }, [expanded]);

  useEffect(() => {
    const prev = prevChatStatusRef.current;
    prevChatStatusRef.current = chatStatus;
    if (
      isChatRuntimeBusy(prev) &&
      (chatStatus === "ready" || chatStatus === "error") &&
      !expanded
    ) {
      aiPanelStore.expand();
    }
  }, [chatStatus, expanded]);

  const anchorStyle = useMemo(
    () =>
      docked
        ? { top: 56, right: 24, bottom: 24, left: "auto" as const }
        : {
            bottom: "1.5rem",
            right: "1.5rem",
            top: "auto" as const,
            left: "auto" as const,
          },
    [docked],
  );

  const motionOffset = useMemo(
    () =>
      mode === "floating"
        ? { x: dragOffset.x, y: dragOffset.y }
        : { x: 0, y: 0 },
    [mode, dragOffset],
  );

  const transition = useMemo(
    () =>
      isDragging || isResizing
        ? {
            x: { duration: 0 },
            y: { duration: 0 },
            width: { duration: 0 },
            height: { duration: 0 },
          }
        : { type: "spring" as const, stiffness: 280, damping: 28 },
    [isDragging, isResizing],
  );

  const collapsedMotion = useMemo(
    () =>
      !expanded
        ? {
            whileHover: {
              scale: 1.02,
              boxShadow: `0 4px 16px ${PRISMATIC_GLOW}`,
            },
            whileTap: { scale: 0.98 },
            transition: { type: "spring" as const, stiffness: 400, damping: 20 },
          }
        : {},
    [expanded],
  );

  return (
    <motion.div
      ref={rootRef}
      className={[
        "fixed z-[100] overflow-hidden rounded-3xl",
        !expanded ? "cursor-pointer" : "",
      ].join(" ")}
      initial={false}
      animate={{
        width: panelSize.width,
        height: panelSize.height,
        x: motionOffset.x,
        y: motionOffset.y,
      }}
      transition={transition}
      style={{
        ...anchorStyle,
        boxShadow: expanded
          ? "0 0 0 1px var(--border), 0 25px 50px -12px rgba(0, 0, 0, 0.25)"
          : "0 4px 20px rgba(26, 74, 53, 0.4)",
      }}
      onClick={() => {
        if (!expanded) aiPanelStore.expand();
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      {...collapsedMotion}
    >
      {!expanded ? (
        <PrismaticEffect isHovered={hovered} className="rounded-3xl" />
      ) : null}

      {expanded ? (
        <div className="absolute inset-0 rounded-3xl bg-card" />
      ) : null}

      <FabButtonContent busy={fabBusy} visible={!expanded} />

      <div
        className="absolute inset-0"
        style={{
          visibility: expanded ? "visible" : "hidden",
          pointerEvents: expanded ? "auto" : "none",
        }}
        aria-hidden={!expanded}
      >
        {expanded ? (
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

      {mode === "floating" ? (
        <div
          onPointerDown={(event) => {
            aiPanelStore.startResize(event);
          }}
          className="absolute left-0 top-0 z-20 h-5 w-5 cursor-nwse-resize"
          aria-label="Resize panel"
          role="separator"
        />
      ) : null}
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
