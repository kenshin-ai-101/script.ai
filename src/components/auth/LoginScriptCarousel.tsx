"use client";

import { useEffect, useRef, useState } from "react";
import {
  LOGIN_SCRIPT_CHAR_MS,
  type LoginScript,
  type LoginScriptLine,
} from "@/lib/login-scripts";

function lineClassName(type: LoginScriptLine["type"]) {
  const base = "leading-relaxed";
  switch (type) {
    case "scene":
      return `${base} font-screenplay text-sm font-semibold uppercase md:text-base`;
    case "character":
      return `${base} font-screenplay text-sm font-semibold uppercase md:text-base mt-3`;
    case "dialogue":
      return `${base} font-screenplay text-sm md:text-base ml-8 md:ml-12`;
    case "action":
      return `${base} font-screenplay text-sm md:text-base mt-2`;
    case "transition":
      return `${base} font-screenplay text-sm font-semibold uppercase md:text-base mt-4`;
    default:
      return base;
  }
}

function ScriptLineRow({
  line,
  partial,
}: {
  line: LoginScriptLine;
  partial?: string;
}) {
  return <p className={lineClassName(line.type)}>{partial ?? line.text}</p>;
}

export function LoginScriptCarousel({
  script,
  onComplete,
}: {
  script: LoginScript;
  onComplete: () => void;
}) {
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
    currentLine && charIndex > 0
      ? currentLine.text.slice(0, charIndex)
      : undefined;

  return (
    <div
      className="flex h-full w-full flex-col"
      style={{ backgroundColor: "#FEFEFE" }}
    >
      <div className="mb-6 px-16 pt-8">
        <p
          className="text-base font-medium tracking-wider"
          style={{
            color: "#293b1f",
            fontFamily: '"Courier Prime", "Courier New", Courier, monospace',
          }}
        >
          {script.title}
        </p>
      </div>
      <div
        ref={scrollRef}
        className="relative flex-1 overflow-y-auto px-16 pb-16 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {completedLines.map((line, index) => (
          <ScriptLineRow key={`${line.type}-${index}`} line={line} />
        ))}
        {currentLine && partial !== undefined && (
          <ScriptLineRow line={currentLine} partial={partial} />
        )}
      </div>
    </div>
  );
}
