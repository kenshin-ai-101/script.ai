"use client";

import { useSyncExternalStore } from "react";

export type AiPanelMode = "collapsed" | "floating" | "docked";

export type AiPanelViewport = { width: number; height: number };

export type AiPanelSize = { width: number; height: number };

export type ChatRuntimeStatus =
  | "idle"
  | "submitted"
  | "streaming"
  | "ready"
  | "error";

type PanelState = {
  mode: AiPanelMode;
  dragOffset: { x: number; y: number };
  floatingSize: { dw: number; dh: number };
  isDragging: boolean;
  isResizing: boolean;
  chatStatus: ChatRuntimeStatus;
};

const COLLAPSED_SIZE: AiPanelSize = { width: 130, height: 44 };

let state: PanelState = {
  mode: "collapsed",
  dragOffset: { x: 0, y: 0 },
  floatingSize: { dw: 0, dh: 0 },
  isDragging: false,
  isResizing: false,
  chatStatus: "idle",
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function patch(partial: Partial<PanelState>) {
  state = { ...state, ...partial };
  emit();
}

function resetFloatingLayout() {
  return {
    dragOffset: { x: 0, y: 0 },
    floatingSize: { dw: 0, dh: 0 },
  };
}

export function isChatRuntimeBusy(status: ChatRuntimeStatus) {
  return status === "submitted" || status === "streaming";
}

export function computeAiPanelSize(
  mode: AiPanelMode,
  viewport: AiPanelViewport,
  floatingSize: { dw: number; dh: number },
): AiPanelSize {
  const baseHeight = Math.round(viewport.height * (2 / 3));
  const baseWidth = Math.round(0.5625 * baseHeight);

  if (mode === "collapsed") return COLLAPSED_SIZE;
  if (mode === "docked") {
    return { width: baseWidth, height: viewport.height - 80 };
  }

  const maxWidth = Math.round(viewport.width * 0.9);
  const maxHeight = Math.round(viewport.height * 0.9);
  return {
    width: Math.max(320, Math.min(maxWidth, baseWidth + floatingSize.dw)),
    height: Math.max(280, Math.min(maxHeight, baseHeight + floatingSize.dh)),
  };
}

export const aiPanelStore = {
  getState: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  expand() {
    patch({ mode: "floating" });
  },
  collapse() {
    patch({ mode: "collapsed", ...resetFloatingLayout() });
  },
  toggleMode() {
    if (state.mode === "collapsed") {
      patch({ mode: "floating" });
      return;
    }
    patch({ mode: "collapsed", ...resetFloatingLayout() });
  },
  toggleDock() {
    patch({
      mode: state.mode === "docked" ? "floating" : "docked",
    });
  },
  setChatStatus(chatStatus: ChatRuntimeStatus) {
    if (state.chatStatus === chatStatus) return;
    patch({ chatStatus });
  },
  startDrag(event: { clientX: number; clientY: number; preventDefault?: () => void }) {
    if (state.mode !== "floating") return;
    event.preventDefault?.();

    const startX = event.clientX;
    const startY = event.clientY;
    const origin = state.dragOffset;
    patch({ isDragging: true });

    const onMove = (moveEvent: PointerEvent) => {
      patch({
        dragOffset: {
          x: origin.x + (moveEvent.clientX - startX),
          y: origin.y + (moveEvent.clientY - startY),
        },
      });
    };

    const onEnd = () => {
      patch({ isDragging: false });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
  },
  startResize(event: {
    clientX: number;
    clientY: number;
    preventDefault?: () => void;
    stopPropagation?: () => void;
  }) {
    if (state.mode !== "floating") return;
    event.preventDefault?.();
    event.stopPropagation?.();

    const startX = event.clientX;
    const startY = event.clientY;
    const origin = state.floatingSize;
    patch({ isResizing: true });

    const onMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      patch({
        floatingSize: {
          dw: origin.dw - dx,
          dh: origin.dh - dy,
        },
      });
    };

    const onEnd = () => {
      patch({ isResizing: false });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
  },
};

export function useAiPanelStore<T>(selector: (state: PanelState) => T): T {
  return useSyncExternalStore(
    aiPanelStore.subscribe,
    () => selector(aiPanelStore.getState()),
    () => selector(aiPanelStore.getState()),
  );
}

export function useAiPanelOpen() {
  const mode = useAiPanelStore((s) => s.mode);
  return {
    open: mode !== "collapsed",
    mode,
    setOpen: (open: boolean) => {
      if (open) aiPanelStore.expand();
      else aiPanelStore.collapse();
    },
    toggleOpen: () => aiPanelStore.toggleMode(),
  };
}
