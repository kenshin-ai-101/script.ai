"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  LOGIN_SCRIPT_CHAR_MS,
  type LoginScript,
  type LoginScriptLine,
} from "@/lib/login-scripts";

/** Matches laper.ai login script carousel (Courier Prime, 12pt). */
const SCREENPLAY_TYPE_STYLE = {
  fontFamily:
    'var(--font-courier-prime), "Courier Prime", "Courier New", Courier, monospace',
  fontSize: "12pt",
} as const;

const HEADER_FONT_STYLE = {
  fontFamily:
    'var(--font-courier-prime), "Courier Prime", "Courier New", Courier, monospace',
} as const;

const PAPER_RULES_STYLE = {
  backgroundImage: `
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 23px,
      rgba(0, 0, 0, 0.08) 23px,
      rgba(0, 0, 0, 0.08) 24px
    ),
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent 2px,
      rgba(0, 0, 0, 0.02) 2px,
      rgba(0, 0, 0, 0.02) 3px
    )
  `,
  backgroundColor: "#FEFEFE",
} as const;

function lineClassName(type: LoginScriptLine["type"]) {
  const base = "leading-relaxed";
  switch (type) {
    case "scene":
      return `${base} font-bold uppercase text-foreground mb-4`;
    case "character":
      return `${base} font-bold uppercase text-foreground ml-[40%] mb-1 mt-4`;
    case "dialogue":
      return `${base} text-muted-foreground ml-[25%] mr-[25%] mb-2`;
    case "action":
      return `${base} text-muted-foreground mb-3`;
    case "transition":
      return `${base} uppercase text-foreground text-right mb-4 mt-4`;
    default:
      return base;
  }
}

function ScriptLineBlock({
  line,
  partial,
  showCaret,
}: {
  line: LoginScriptLine;
  partial?: string;
  showCaret?: boolean;
}) {
  return (
    <div className={lineClassName(line.type)} style={SCREENPLAY_TYPE_STYLE}>
      {partial ?? line.text}
      {showCaret ? (
        <span className="ml-0.5 inline-block h-[1em] w-0.5 animate-pulse bg-foreground" />
      ) : null}
    </div>
  );
}

export function LoginScriptCarousel({
  script,
  onComplete,
}: {
  script: LoginScript;
  onComplete: () => void;
}) {
  const { dict } = useDictionary();
  const copy = dict.loginPage.scriptCarousel;
  const draftNumber = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < script.id.length; i++) {
      hash = (hash * 31 + script.id.charCodeAt(i)) % 99;
    }
    return (hash + 1).toString().padStart(2, "0");
  }, [script.id]);

  const [completedLines, setCompletedLines] = useState<LoginScriptLine[]>([]);
  const [lineIndex, setLineIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (lineIndex >= script.lines.length) {
      const timer = window.setTimeout(() => onComplete(), 1500);
      return () => window.clearTimeout(timer);
    }

    const line = script.lines[lineIndex]!;
    const delay = LOGIN_SCRIPT_CHAR_MS[line.type] ?? 10;

    if (charIndex < line.text.length) {
      const timer = window.setTimeout(() => setCharIndex((c) => c + 1), delay);
      return () => window.clearTimeout(timer);
    }

    const timer = window.setTimeout(() => {
      setCompletedLines((prev) => [...prev, line]);
      setLineIndex((i) => i + 1);
      setCharIndex(0);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [charIndex, lineIndex, onComplete, script.lines]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [completedLines, charIndex]);

  const currentLine = script.lines[lineIndex];
  const partial =
    currentLine && charIndex > 0 ? currentLine.text.slice(0, charIndex) : "";

  return (
    <div className="relative h-full w-full overflow-hidden bg-background">
      <div
        className="pointer-events-none absolute inset-0"
        style={PAPER_RULES_STYLE}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute top-0 bottom-0 left-4 flex flex-col items-center justify-start gap-6 pt-8"
        aria-hidden
      >
        {Array.from({ length: 20 }).map((_, index) => (
          <div key={index} className="h-2 w-2 rounded-full bg-border" />
        ))}
      </div>
      <div
        ref={scrollRef}
        className="relative h-full overflow-y-auto px-16 pt-8 pb-16 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="mb-6">
          <p
            className="mb-1.5 text-base font-medium tracking-wider"
            style={{ color: "#293b1f", ...HEADER_FONT_STYLE }}
          >
            {script.title}
          </p>
          <div
            className="flex items-center gap-4 text-xs"
            style={{ color: "#979e8a", ...HEADER_FONT_STYLE }}
          >
            <span>
              {copy.draft} #{draftNumber}
            </span>
            <span>•</span>
            <span>{copy.revision} A</span>
            <span>•</span>
            <span>{copy.screenplay}</span>
          </div>
        </div>
        {completedLines.map((line, index) => (
          <ScriptLineBlock key={`${line.type}-${index}`} line={line} />
        ))}
        {currentLine && charIndex > 0 && (
          <ScriptLineBlock
            line={currentLine}
            partial={partial}
            showCaret
          />
        )}
      </div>
      <div
        className="pointer-events-none absolute right-0 bottom-0 left-0 h-24 bg-gradient-to-t from-background to-transparent"
        aria-hidden
      />
    </div>
  );
}
