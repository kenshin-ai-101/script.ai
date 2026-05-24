"use client";

import type { ScoutStatus } from "@/lib/laper-loro";

const SCOUT_STATUS_OPTIONS: {
  value: ScoutStatus;
  dotColor: string;
  activeRing: string;
  activeBg: string;
}[] = [
  {
    value: "pending",
    dotColor: "bg-muted-foreground/60",
    activeRing: "ring-muted-foreground/40",
    activeBg: "bg-muted",
  },
  {
    value: "scouted",
    dotColor: "bg-blue-500",
    activeRing: "ring-blue-500/40",
    activeBg: "bg-blue-500/10",
  },
  {
    value: "approved",
    dotColor: "bg-primary",
    activeRing: "ring-primary/40",
    activeBg: "bg-primary/10",
  },
  {
    value: "rejected",
    dotColor: "bg-destructive",
    activeRing: "ring-destructive/40",
    activeBg: "bg-destructive/10",
  },
];

type LocationScoutStatusPickerProps = {
  value: ScoutStatus;
  onChange: (value: ScoutStatus) => void;
  labels: Record<ScoutStatus, string>;
};

/** Production `Vn` — four-button scout status picker. */
export function LocationScoutStatusPicker({
  value,
  onChange,
  labels,
}: LocationScoutStatusPickerProps) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {SCOUT_STATUS_OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={[
              "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all",
              active
                ? `${option.activeBg} border-transparent text-foreground ring-2 ${option.activeRing}`
                : "border-border bg-background text-muted-foreground hover:bg-muted/50",
            ].join(" ")}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${option.dotColor}`}
            />
            <span className="truncate">{labels[option.value]}</span>
          </button>
        );
      })}
    </div>
  );
}
