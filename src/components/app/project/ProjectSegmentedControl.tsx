"use client";

type Option<T extends string> = {
  value: T;
  label: string;
};

type ProjectSegmentedControlProps<T extends string> = {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
};

/** Production-style centered segmented control (script view / format). */
export function ProjectSegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: ProjectSegmentedControlProps<T>) {
  return (
    <div
      className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5"
      role="tablist"
      aria-label={ariaLabel}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={[
            "rounded-md px-3 py-1 text-xs font-medium transition-colors",
            value === opt.value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          ].join(" ")}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
