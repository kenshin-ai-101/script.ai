"use client";

import { ArrowUp } from "lucide-react";

/** Production bottom-right Laper AI launcher on the script page. */
export function LaperAiFab() {
  return (
    <button
      type="button"
      className="fixed bottom-5 z-30 inline-flex items-center gap-2 rounded-full bg-[#1a4a35] px-4 py-2.5 text-sm font-medium text-white shadow-lg transition-transform hover:brightness-110 active:scale-[0.98] max-[1200px]:right-5 min-[1200px]:right-[calc(260px+1.25rem)]"
      aria-label="Laper AI"
    >
      <span>Laper AI</span>
      <ArrowUp className="h-4 w-4" strokeWidth={2} />
    </button>
  );
}
