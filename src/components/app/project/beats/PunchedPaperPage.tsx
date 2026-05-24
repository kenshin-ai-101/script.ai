"use client";

import type { CSSProperties, ReactNode } from "react";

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

type PunchedPaperPageProps = {
  title: string;
  dateLabel: string;
  variant?: "lined" | "plain";
  maxWidthClassName?: string;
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
  children,
}: PunchedPaperPageProps) {
  const paperStyle: CSSProperties =
    variant === "lined" ? linedPaperStyle : plainPaperStyle;
  const displayDate = dateLabel.trim() || formatFallbackDate();

  return (
    <div
      className="min-h-0 flex-1 overflow-y-auto px-6 py-8"
      style={{
        backgroundColor: "#f3f5f4",
        backgroundImage:
          "radial-gradient(circle, rgba(126, 151, 140, 0.22) 1px, transparent 1px)",
        backgroundSize: "18px 18px",
      }}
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
    </div>
  );
}
