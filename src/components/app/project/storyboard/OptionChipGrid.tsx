"use client";

type OptionChipGridProps<T extends string> = {
  value: string;
  options: readonly T[];
  labels: Record<string, string>;
  onChange: (value: T) => void;
  columns?: 2 | 3 | 4;
};

/** Production-style chip picker for shot parameters. */
export function OptionChipGrid<T extends string>({
  value,
  options,
  labels,
  onChange,
  columns = 4,
}: OptionChipGridProps<T>) {
  const gridClass =
    columns === 2
      ? "grid-cols-2"
      : columns === 3
        ? "grid-cols-3"
        : "grid-cols-4";

  return (
    <div className={`grid ${gridClass} gap-2`}>
      {options.map((option) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={[
              "rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-all",
              active
                ? "border-transparent bg-[#1a4a35]/10 text-[#171a19] ring-2 ring-[#1a4a35]/35"
                : "border-[#e4e8e6] bg-white text-[#6b7280] hover:bg-[#f5f7f6]",
            ].join(" ")}
          >
            <span className="line-clamp-2">{labels[option] ?? option}</span>
          </button>
        );
      })}
    </div>
  );
}
