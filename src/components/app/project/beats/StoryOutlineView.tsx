"use client";

import { useEffect, useRef, useState } from "react";

type StoryOutlineViewProps = {
  title: string;
  dateLabel: string;
  value: string;
  placeholder: string;
  onChange: (text: string) => void;
};

function formatOutlineDateLabel(date: Date): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}/${mm}/${dd}`;
}

/** Outline tab — notebook paper with episode story outline (production). */
export function StoryOutlineView({
  title,
  dateLabel,
  value,
  placeholder,
  onChange,
}: StoryOutlineViewProps) {
  const [draft, setDraft] = useState(value);
  const saveTimer = useRef<number | null>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(
    () => () => {
      if (saveTimer.current != null) window.clearTimeout(saveTimer.current);
    },
    [],
  );

  const flush = (next: string) => {
    if (saveTimer.current != null) window.clearTimeout(saveTimer.current);
    onChange(next);
  };

  const schedule = (next: string) => {
    setDraft(next);
    if (saveTimer.current != null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => onChange(next), 450);
  };

  const displayDate = dateLabel.trim() || formatOutlineDateLabel(new Date());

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
      <article className="relative mx-auto min-h-[640px] max-w-[720px] rounded-sm bg-[#fdfdfb] px-10 py-10 shadow-[0_8px_28px_rgba(15,23,42,0.08),0_2px_6px_rgba(15,23,42,0.04)]">
        <div
          className="pointer-events-none absolute bottom-6 left-3 top-6 w-5"
          aria-hidden
        >
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-[#d8deda] bg-[#f7f9f8]"
              style={{ top: `${i * 34 + 4}px` }}
            />
          ))}
        </div>
        <div className="pl-4">
          <h4 className="text-[15px] font-semibold text-[#171a19]">{title}</h4>
          <p className="mt-1 text-[12px] tabular-nums text-[#89928e]">
            {displayDate}
          </p>
          <textarea
            value={draft}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(e) => schedule(e.target.value)}
            onBlur={() => flush(draft)}
            className="mt-6 min-h-[480px] w-full resize-none border-0 bg-transparent p-0 text-[14px] leading-[1.75] text-[#39433f] outline-none placeholder:text-[#b0bab4]"
          />
        </div>
      </article>
    </div>
  );
}
