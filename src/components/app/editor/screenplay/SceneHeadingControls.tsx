"use client";

import { useMemo } from "react";
import { ChevronDown } from "lucide-react";
import { Editor, Transforms } from "slate";
import { ReactEditor, useSlate } from "slate-react";

import { useDictionary } from "@/i18n/dictionary-context";
import {
  formatSceneHeading,
  parseSceneHeading,
  type ParsedSceneHeading,
} from "@/lib/project-script-ui";
import type { ScreenplayElement } from "@/types/slate-screenplay";

const LOCATION_TYPES: ParsedSceneHeading["locationType"][] = [
  "INT",
  "EXT",
  "INT_EXT",
];

const TIMES = ["DAY", "NIGHT", "MORNING", "EVENING", "DUSK", "DAWN"] as const;

type SceneHeadingControlsProps = {
  element: ScreenplayElement;
};

function ChipButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      className="inline-flex h-7 items-center gap-0.5 rounded-md border border-border/80 bg-muted/50 px-2 text-xs font-medium uppercase tracking-wide text-foreground hover:bg-muted"
    >
      {label}
      <ChevronDown className="h-3 w-3 text-muted-foreground" strokeWidth={2} />
    </button>
  );
}

/** Production scene-heading chips (INT / location / time). */
export function SceneHeadingControls({ element }: SceneHeadingControlsProps) {
  const editor = useSlate();
  const { dict } = useDictionary();
  const p = dict.app.project.scenes;

  const path = useMemo(() => {
    try {
      return ReactEditor.findPath(editor, element);
    } catch {
      return null;
    }
  }, [editor, element]);

  const parsed = useMemo(() => {
    if (!path) return parseSceneHeading("");
    return parseSceneHeading(Editor.string(editor, path));
  }, [editor, path, element]);

  const applyParsed = (next: ParsedSceneHeading) => {
    if (!path) return;
    const heading = formatSceneHeading(next);
    const start = Editor.start(editor, path);
    const end = Editor.end(editor, path);
    Transforms.select(editor, { anchor: start, focus: end });
    Transforms.delete(editor);
    Transforms.insertText(editor, heading, { at: start });
    ReactEditor.focus(editor);
  };

  const typeLabel =
    parsed.locationType === "EXT"
      ? p.locationType.ext
      : parsed.locationType === "INT_EXT"
        ? p.locationType.intExt
        : p.locationType.int;

  const timeLabel =
    p.timeOfDay[parsed.timeOfDay as keyof typeof p.timeOfDay] ??
    parsed.timeOfDay;

  const cycleType = () => {
    const idx = LOCATION_TYPES.indexOf(parsed.locationType);
    const next = LOCATION_TYPES[(idx + 1) % LOCATION_TYPES.length] ?? "INT";
    applyParsed({ ...parsed, locationType: next });
  };

  const cycleTime = () => {
    const idx = TIMES.indexOf(parsed.timeOfDay as (typeof TIMES)[number]);
    const next = TIMES[(idx + 1) % TIMES.length] ?? "DAY";
    applyParsed({ ...parsed, timeOfDay: next });
  };

  return (
    <div
      contentEditable={false}
      className="mb-1 flex flex-wrap items-center gap-1.5"
    >
      <ChipButton label={typeLabel} onClick={cycleType} />
      <ChipButton
        label={parsed.locationName === "—" ? "LOCATION" : parsed.locationName}
        onClick={() => {
          /* location edited inline in the heading text */
          ReactEditor.focus(editor);
        }}
      />
      <ChipButton label={timeLabel} onClick={cycleTime} />
    </div>
  );
}
