"use client";

import { BookOpen, FileText, List } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import type { ScriptViewMode } from "@/lib/project-script-ui";

type ScriptViewModeToggleProps = {
  value: ScriptViewMode;
  onChange: (value: ScriptViewMode) => void;
};

/** Production center toolbar: Script / Outline / Cover with icons. */
export function ScriptViewModeToggle({
  value,
  onChange,
}: ScriptViewModeToggleProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;

  const options: { value: ScriptViewMode; label: string; icon: typeof FileText }[] =
    [
      { value: "script", label: p.viewModes.script, icon: FileText },
      { value: "outline", label: p.viewModes.outline, icon: List },
      { value: "cover", label: p.viewModes.cover, icon: BookOpen },
    ];

  return (
    <div
      className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5"
      role="tablist"
      aria-label={p.viewModeLabel}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={[
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors",
              active
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
