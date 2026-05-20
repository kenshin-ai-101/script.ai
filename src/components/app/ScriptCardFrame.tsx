"use client";

import {
  useId,
  type CSSProperties,
  type KeyboardEventHandler,
  type MouseEventHandler,
  type ReactNode,
} from "react";

import {
  SCRIPT_CARD_HEIGHT_PX,
  SCRIPT_CARD_WIDTH_PX,
} from "@/components/app/script-card-dimensions";

const BINDING_STYLE: CSSProperties = {
  backgroundImage: `
    repeating-linear-gradient(
      to bottom,
      transparent,
      transparent 12px,
      var(--border) 12px,
      var(--border) 13px
    ),
    linear-gradient(to right, var(--border), var(--border))
  `,
  backgroundSize: "5px 13px, 1px 13px",
  backgroundPosition: "center center, right center",
  backgroundRepeat: "repeat-y, repeat-y",
};

type ScriptCardFrameProps = {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  muted?: boolean;
  title?: string;
  /** Top-right slot (e.g. ⋯ menu). Must call stopPropagation on pointer events. */
  actions?: ReactNode;
};

/** Dashed “new / import” screenplay card (production AddProjectCard / ImportProjectCard). */
export function DashedScriptCard({
  children,
  onClick,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, "");

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative inline-block cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98] ${className}`}
      style={{ width: SCRIPT_CARD_WIDTH_PX, height: SCRIPT_CARD_HEIGHT_PX }}
    >
      <div
        className="absolute rounded-sm border border-border bg-accent opacity-70 transition-all duration-300"
        style={{
          width: "100%",
          height: "100%",
          top: 6,
          left: 6,
          transform: "rotate(-1.5deg)",
          boxShadow: "1px 1px 3px rgba(0, 0, 0, 0.03)",
        }}
      />
      <div
        className="absolute rounded-sm border border-border bg-accent opacity-85 transition-all duration-300"
        style={{
          width: "100%",
          height: "100%",
          top: 3,
          left: 3,
          transform: "rotate(1deg)",
          boxShadow: "1px 1px 2px rgba(0, 0, 0, 0.03)",
        }}
      />
      <div
        className="relative flex flex-col items-center justify-center rounded-sm bg-background p-6 transition-all group-hover:shadow-lg"
        style={{ width: "100%", height: "100%" }}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full text-foreground/40"
          aria-hidden
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="currentColor" />
              <stop offset="100%" stopColor="rgba(20, 83, 45, 0.6)" />
            </linearGradient>
          </defs>
          <rect
            x="1"
            y="1"
            width={SCRIPT_CARD_WIDTH_PX - 2}
            height={SCRIPT_CARD_HEIGHT_PX - 2}
            rx="2"
            ry="2"
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="2"
            strokeDasharray="6 4"
          />
        </svg>
        {children}
      </div>
    </button>
  );
}

/** Stacked screenplay cover (production ProjectCoverCard). */
export function StackedProjectCard({
  children,
  onClick,
  muted = false,
  actions,
  onContextMenu,
}: ScriptCardFrameProps & {
  onContextMenu?: MouseEventHandler<HTMLDivElement>;
}) {
  const handleKeyDown: KeyboardEventHandler<HTMLDivElement> = (event) => {
    if (!onClick) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      onContextMenu={onContextMenu}
      className={`group relative inline-block cursor-pointer text-left transition-transform duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] ${muted ? "opacity-70" : ""}`}
      style={{ width: SCRIPT_CARD_WIDTH_PX, height: SCRIPT_CARD_HEIGHT_PX }}
    >
      <div
        className="absolute inset-0 rounded-sm border border-border bg-background shadow-sm transition-all duration-300 ease-out group-hover:-rotate-[4deg] group-hover:shadow-lg group-hover:shadow-primary/15"
        style={{ transform: "rotate(-1.5deg)", transformOrigin: "center center" }}
      />
      <div
        className="absolute inset-0 rounded-sm border border-border bg-background shadow-sm transition-all duration-300 ease-out group-hover:rotate-[3deg] group-hover:shadow-md group-hover:shadow-primary/12"
        style={{ transform: "rotate(0.8deg)", transformOrigin: "center center" }}
      />
      <div className="relative h-full overflow-hidden rounded-sm border border-border bg-background">
        {actions}
        <div
          className="absolute bottom-0 left-0 top-0 w-6 border-r border-dashed border-border"
          style={BINDING_STYLE}
        />
        <div className="flex h-full flex-col p-4 pl-8">{children}</div>
      </div>
    </div>
  );
}
