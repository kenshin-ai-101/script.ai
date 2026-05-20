"use client";

import { useDictionary } from "@/i18n/dictionary-context";

/** Production collaborator pill on the script page. */
export function CollaboratorsBadge({ count = 2 }: { count?: number }) {
  const { dict } = useDictionary();
  const label = dict.app.project.writers.replace("{count}", String(count));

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
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
