"use client";

import { useDictionary } from "@/i18n/dictionary-context";
import { MODULE_DEMO_ASSETS } from "@/lib/constants";

const dotGridStyle = {
  backgroundImage:
    "radial-gradient(circle at center, rgba(130, 130, 130, 0.35) 1px, transparent 1px)",
  backgroundSize: "14px 14px",
  backgroundPosition: "center center",
} as const;

type ScriptLineType = "scene" | "action" | "character" | "dialogue";

type ScriptLine = {
  type: ScriptLineType;
  text: string;
  caret?: "primary" | "amber";
};

function CollaboratorsBadge({ writersLabel }: { writersLabel: string }) {
  return (
    <div className="absolute right-3 top-3 z-10 flex items-center gap-2 rounded-full border border-border/60 bg-background/90 px-2.5 py-1 shadow-sm backdrop-blur-sm">
      <div className="flex -space-x-1.5">
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-background text-[10px] font-semibold text-primary-foreground"
          style={{ backgroundColor: "hsl(var(--primary))" }}
        >
          A
        </span>
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-background text-[10px] font-semibold text-white"
          style={{ backgroundColor: "#f59e0b" }}
        >
          B
        </span>
      </div>
      <span className="text-xs text-muted-foreground">{writersLabel}</span>
    </div>
  );
}

function ScriptLineRow({ line }: { line: ScriptLine }) {
  const caretClass = line.caret === "amber" ? "bg-[#f59e0b]" : "bg-primary";
  const showCaret = Boolean(line.caret);

  if (line.type === "scene") {
    return (
      <p className="mt-4 font-screenplay text-sm font-semibold uppercase first:mt-0 md:text-base">
        {line.text}
        {showCaret ? (
          <span
            className={`ml-0.5 inline-block h-4 w-0.5 animate-pulse align-middle ${caretClass}`}
          />
        ) : null}
      </p>
    );
  }

  if (line.type === "action") {
    return (
      <p className="mt-2 font-screenplay text-sm leading-relaxed text-muted-foreground md:text-base">
        {line.text}
        {showCaret ? (
          <span
            className={`ml-0.5 inline-block h-4 w-0.5 animate-pulse align-middle ${caretClass}`}
          />
        ) : null}
      </p>
    );
  }

  if (line.type === "character") {
    return (
      <p className="mt-3 text-center font-screenplay text-sm font-semibold uppercase md:text-base">
        {line.text}
      </p>
    );
  }

  return (
    <p className="mx-[19%] mt-1 font-screenplay text-sm leading-relaxed md:text-base">
      {line.text}
      {showCaret ? (
        <span
          className={`ml-0.5 inline-block h-4 w-0.5 animate-pulse align-middle ${caretClass}`}
        />
      ) : null}
    </p>
  );
}

function ScriptPage({
  lines,
  header,
}: {
  lines: ScriptLine[];
  header?: React.ReactNode;
}) {
  return (
    <div className="relative min-h-96 rounded-sm bg-muted px-8 py-8 shadow-lg md:px-16 md:py-12">
      {header}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-sm opacity-30 mix-blend-multiply"
        style={{
          backgroundImage: `url(${MODULE_DEMO_ASSETS.paperBackground})`,
          backgroundRepeat: "repeat",
        }}
      />
      <div className="relative">
        {lines.map((line, index) => (
          <ScriptLineRow key={`${line.type}-${index}`} line={line} />
        ))}
      </div>
    </div>
  );
}

export function WritingAssistantDemo() {
  const { dict } = useDictionary();
  const demo = dict.modules.writing.demo;
  const lines = demo.lines as ScriptLine[];

  return (
    <div
      className="h-96 w-full rounded-lg bg-cover bg-center p-4 md:h-[45rem] md:p-12"
      style={{
        backgroundImage: `url(${MODULE_DEMO_ASSETS.writingFrameBackground})`,
      }}
    >
      <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-border/20 bg-card shadow-[var(--shadow-lg)]">
        <div className="flex h-9 shrink-0 items-center border-b border-border/20 px-2 md:h-10">
          <div className="flex w-full items-center gap-3">
            <div className="flex items-center gap-1.5 px-1.5">
              <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
              <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
              <span className="h-2 w-2 rounded-full bg-muted-foreground/30 md:h-2.5 md:w-2.5" />
            </div>
            <p className="flex-1 truncate text-center text-xs text-muted-foreground opacity-70 md:text-sm">
              {dict.modules.writing.label}
            </p>
            <span className="w-[52px] shrink-0 md:w-[60px]" aria-hidden />
          </div>
        </div>

        <div
          className="relative min-h-0 flex-1 overflow-y-auto"
          style={dotGridStyle}
        >
          <div className="flex min-h-full flex-col items-center p-4 md:p-8">
            <div className="relative w-full max-w-2xl">
              <ScriptPage
                lines={lines}
                header={<CollaboratorsBadge writersLabel={demo.writers} />}
              />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-border/20 bg-accent/80 px-4 py-2 text-xs text-muted-foreground md:px-6 md:text-sm">
          <span>{demo.pageScene}</span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            {demo.crdtSynced}
          </span>
        </div>
      </div>
    </div>
  );
}
