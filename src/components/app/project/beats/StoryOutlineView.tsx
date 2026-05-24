"use client";

import { useEffect, useRef, useState } from "react";

import { PunchedPaperPage } from "@/components/app/project/beats/PunchedPaperPage";

type StoryOutlineViewProps = {
  title: string;
  dateLabel: string;
  value: string;
  placeholder: string;
  onChange: (text: string) => void;
};

/** Outline tab — punched notebook with freeform story outline (production). */
export function StoryOutlineView({
  title,
  dateLabel,
  value,
  placeholder,
  onChange,
}: StoryOutlineViewProps) {
  const [draft, setDraft] = useState(value);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  const flush = (next: string) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    onChange(next);
  };

  const schedule = (next: string) => {
    setDraft(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => onChange(next), 450);
  };

  return (
    <PunchedPaperPage title={title} dateLabel={dateLabel} variant="plain">
      <textarea
        value={draft}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => schedule(e.target.value)}
        onBlur={() => flush(draft)}
        className="mt-6 min-h-[480px] w-full resize-none border-0 bg-transparent p-0 text-[14px] leading-[1.75] text-[#39433f] outline-none placeholder:text-[#b0bab4]"
      />
    </PunchedPaperPage>
  );
}
