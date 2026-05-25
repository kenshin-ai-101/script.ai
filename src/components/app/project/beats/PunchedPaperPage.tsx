"use client";

import { Plus } from "lucide-react";
import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";

import { ProximityDotGrid } from "@/components/ui/ProximityDotGrid";
import {
  PROJECT_PAPER_DOT_GRID,
  PROJECT_PAPER_DOT_GRID_BG,
} from "@/lib/project-dot-grid";

const BOTTOM_HOVER_ZONE_PX = 120;

const HOLE_COUNT = 18;
const HOLE_PITCH_PX = 34;
const HOLE_OFFSET_PX = 4;

const linedPaperStyle = {
  backgroundColor: "#fffefb",
  backgroundImage: [
    "repeating-linear-gradient(transparent, transparent 31px, rgba(174, 184, 178, 0.35) 31px, rgba(174, 184, 178, 0.35) 32px)",
    "linear-gradient(90deg, rgba(232, 236, 233, 0.9) 0, rgba(232, 236, 233, 0.9) 52px, transparent 52px)",
  ].join(", "),
  backgroundSize: "100% 32px, 100% 100%",
} as const;

const plainPaperStyle = {
  backgroundColor: "#fdfdfb",
} as const;

type PunchedPaperBottomAction = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
};

type PunchedPaperPageProps = {
  title: string;
  dateLabel: string;
  variant?: "lined" | "plain";
  maxWidthClassName?: string;
  bottomAction?: PunchedPaperBottomAction;
  children: ReactNode;
};

function formatFallbackDate(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yy}/${mm}/${dd}`;
}

/** Shared notebook page — single left column of punch holes (production layout). */
export function PunchedPaperPage({
  title,
  dateLabel,
  variant = "plain",
  maxWidthClassName = "max-w-[720px]",
  bottomAction,
  children,
}: PunchedPaperPageProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [bottomHover, setBottomHover] = useState(false);
  const paperStyle: CSSProperties =
    variant === "lined" ? linedPaperStyle : plainPaperStyle;
  const displayDate = dateLabel.trim() || formatFallbackDate();

  const onMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!bottomAction || bottomAction.disabled) {
        setBottomHover(false);
        return;
      }
      const el = scrollRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setBottomHover(event.clientY > rect.bottom - BOTTOM_HOVER_ZONE_PX);
    },
    [bottomAction],
  );

  const onMouseLeave = useCallback(() => setBottomHover(false), []);

  const showBottomAction =
    Boolean(bottomAction) && !bottomAction?.disabled && bottomHover;

  const trackingRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={trackingRef}
      className="relative min-h-0 flex-1 overflow-hidden"
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
    >
      <ProximityDotGrid
        trackingRef={trackingRef}
        className="absolute inset-0 z-0"
        style={{ backgroundColor: PROJECT_PAPER_DOT_GRID_BG }}
        {...PROJECT_PAPER_DOT_GRID}
      />
      <div
        ref={scrollRef}
        className="absolute inset-0 z-10 overflow-y-auto px-6 py-8"
      >
      <article
        className={[
          "relative mx-auto min-h-[640px] rounded-sm py-10 shadow-[0_8px_28px_rgba(15,23,42,0.08),0_2px_6px_rgba(15,23,42,0.04)]",
          maxWidthClassName,
          variant === "lined" ? "pr-8 pl-0" : "px-10",
        ].join(" ")}
        style={paperStyle}
      >
        <div
          className="pointer-events-none absolute bottom-6 left-3 top-6 w-5"
          aria-hidden
        >
          {Array.from({ length: HOLE_COUNT }).map((_, i) => (
            <span
              key={i}
              className="absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-[#d8deda] bg-[#f7f9f8]"
              style={{ top: `${i * HOLE_PITCH_PX + HOLE_OFFSET_PX}px` }}
            />
          ))}
        </div>
        <div className={variant === "lined" ? "pl-[52px]" : "pl-4"}>
          <h4 className="font-[family-name:var(--font-serif,ui-serif,Georgia)] text-[15px] font-semibold text-[#171a19]">
            {title}
          </h4>
          <p className="mt-1 text-[12px] tabular-nums text-[#89928e]">
            {displayDate}
          </p>
          {children}
        </div>
      </article>

      {bottomAction ? (
        <div className="pointer-events-none sticky bottom-0 z-10 -mt-24 flex h-24 items-end justify-center pb-5">
          <button
            type="button"
            aria-label={bottomAction.label}
            disabled={bottomAction.disabled}
            onClick={bottomAction.onClick}
            className={[
              "pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full",
              "bg-[#1d503c] text-white shadow-[0_4px_16px_rgba(29,80,60,0.35)]",
              "transition-all duration-200 hover:bg-[#184331] disabled:opacity-40",
              showBottomAction
                ? "scale-100 opacity-100"
                : "pointer-events-none scale-90 opacity-0",
            ].join(" ")}
          >
            <Plus className="h-4 w-4" strokeWidth={2.25} />
          </button>
        </div>
      ) : null}
      </div>
    </div>
  );
}
