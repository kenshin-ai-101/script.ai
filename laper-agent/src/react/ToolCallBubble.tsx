"use client";

import {
  Check,
  Clapperboard,
  FileText,
  List,
  Loader2,
  MapPin,
  Pencil,
  Search,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useMemo } from "react";

import { getToolInputPath } from "./tool-call-config";
import { phraseForToolState } from "./tool-call-intent";
import { createToolCallLabelTranslator } from "./tool-call-labels";

export type ToolCallBubbleProps = {
  toolName: string;
  input: unknown;
  state?: string;
  locale?: "zh" | "en";
};

function toolNameFromPart(part: Record<string, unknown>): string {
  if (typeof part.toolName === "string") return part.toolName;
  const type = String(part.type ?? "");
  if (type.startsWith("tool-")) return type.slice(5);
  return "unknown";
}

export function toolInputFromPart(part: Record<string, unknown>): unknown {
  if ("input" in part) return part.input;
  if ("args" in part) return part.args;
  return undefined;
}

export function isTextPart(part: unknown): part is { type: "text"; text: string } {
  return !!part && typeof part === "object" && (part as { type?: string }).type === "text";
}

export function isToolPart(part: unknown): part is Record<string, unknown> {
  if (!part || typeof part !== "object") return false;
  const type = String((part as { type?: string }).type ?? "");
  return type === "dynamic-tool" || type.startsWith("tool-");
}

export function resolveToolName(part: Record<string, unknown>): string {
  return toolNameFromPart(part);
}

function iconForTool(toolName: string, input: unknown): LucideIcon {
  const normalized = toolName === "edit_entities" ? "edit_entity" : toolName;
  switch (normalized) {
    case "read_script":
      return FileText;
    case "grep_script":
    case "grep_workspace":
      return Search;
    case "read_entities": {
      const entityType = String(getToolInputPath(input, "entity_type") ?? "");
      if (entityType.includes("character")) return User;
      if (entityType.includes("location")) return MapPin;
      if (entityType.includes("beat")) return List;
      if (entityType.includes("scene")) return Clapperboard;
      return List;
    }
    case "edit_script":
      return Pencil;
    case "edit_entity": {
      const entityType = String(getToolInputPath(input, "entity_type") ?? "");
      const op = String(getToolInputPath(input, "op") ?? "");
      if (entityType.includes("character") || op.includes("character")) return User;
      if (entityType.includes("location") || op.includes("location")) return MapPin;
      if (entityType.includes("beat") || op.includes("beat")) return List;
      if (entityType.includes("scene") || op.includes("scene")) return Clapperboard;
      return Pencil;
    }
    case "read_file":
    case "list_files":
    case "file_stat":
      return FileText;
    default:
      return Pencil;
  }
}

export function ToolCallBubble({
  toolName,
  input,
  state = "input-streaming",
  locale = "zh",
}: ToolCallBubbleProps) {
  const prefersReducedMotion = useReducedMotion();
  const label = useMemo(() => {
    const t = createToolCallLabelTranslator(locale);
    return phraseForToolState(toolName, input, state, { t });
  }, [toolName, input, state, locale]);

  const Icon = iconForTool(toolName, input);
  const inProgress = state === "input-streaming" || state === "input-available";
  const done = state === "output-available";
  const failed = state === "output-error";

  return (
    <motion.div
      className="flex w-full"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 0.8, 0.36, 1] }}
    >
      <div
        className={[
          "inline-flex max-w-full items-start gap-2 rounded-2xl border border-border bg-background px-3 py-1.5",
          "shadow-[0_1px_2px_rgba(0,0,0,0.04),0_1px_0_0_rgba(255,255,255,0.7)_inset]",
          "dark:shadow-[0_1px_2px_rgba(0,0,0,0.25),0_1px_0_0_rgba(255,255,255,0.04)_inset]",
        ].join(" ")}
      >
        <Icon
          className="mt-0.5 h-[13px] w-[13px] shrink-0 text-foreground/55"
          strokeWidth={2.5}
          aria-hidden
        />
        <span className="min-w-0 break-words text-[13px] leading-relaxed text-foreground/80 [overflow-wrap:anywhere]">
          {label}
        </span>
        {inProgress ? (
          <span
            className="inline-flex shrink-0 items-center text-foreground/55"
            aria-label="running"
          >
            <Loader2 className="h-[13px] w-[13px] animate-spin" />
          </span>
        ) : null}
        {done ? (
          <Check
            className="h-[13px] w-[13px] shrink-0 text-tech-green"
            strokeWidth={2.5}
            aria-label="done"
          />
        ) : null}
        {failed ? (
          <X
            className="h-[13px] w-[13px] shrink-0 text-destructive"
            strokeWidth={2.5}
            aria-label="failed"
          />
        ) : null}
      </div>
    </motion.div>
  );
}
