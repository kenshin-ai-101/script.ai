"use client";

import { useDictionary } from "@/i18n/dictionary-context";

type ScriptFormatToggleProps = {
  value?: "plate";
  onChange?: (value: "plate") => void;
};

/** Production script format segmented control (plate editor active). */
export function ScriptFormatToggle({
  value = "plate",
  onChange,
}: ScriptFormatToggleProps) {
  const { dict } = useDictionary();
  const p = dict.app.project;

  return (
    <div
      className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5"
      role="tablist"
      aria-label={p.scriptTitle}
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === "plate"}
        onClick={() => onChange?.("plate")}
        className={[
          "rounded-md px-3 py-1 text-xs font-medium transition-colors",
          value === "plate"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground",
        ].join(" ")}
      >
        {p.scriptFormatPlate}
      </button>
    </div>
  );
}
