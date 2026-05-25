"use client";

import type { RenderElementProps } from "slate-react";

/** Inline @mention element (production Plate mention node). */
export function ScreenplayMention({
  attributes,
  children,
  element,
}: RenderElementProps) {
  const mention = element as { key?: string; value?: string };
  const label = mention.value?.trim() || "…";
  return (
    <span
      {...attributes}
      contentEditable={false}
      data-mention-id={mention.key}
      className="inline-block rounded-full bg-primary/10 px-2 py-0.5 align-baseline text-sm font-semibold text-primary"
    >
      @{label}
      {children}
    </span>
  );
}
