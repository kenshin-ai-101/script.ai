"use client";

import { ArrowUp } from "lucide-react";

/** Laper AI launcher in the writing tool panel (below the 写作 header). */
export function LaperAiFab() {
  return (
    <button
      type="button"
      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1a4a35] px-4 py-2.5 text-sm font-medium text-white shadow-md transition-transform hover:brightness-110 active:scale-[0.98]"
      aria-label="Laper AI"
    >
      <span>Laper AI</span>
      <ArrowUp className="h-4 w-4" strokeWidth={2} />
    </button>
  );
}
