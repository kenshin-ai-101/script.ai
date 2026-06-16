import type { ReactNode } from "react";

type SettingsRowProps = {
  label: string;
  hint?: string;
  children: ReactNode;
  showBorder?: boolean;
};

export function SettingsRow({
  label,
  hint,
  children,
  showBorder = false,
}: SettingsRowProps) {
  return (
    <div
      className={`flex items-start justify-between gap-20 px-6 py-6 ${
        showBorder ? "border-b border-border" : ""
      }`}
    >
      <div className="flex max-w-60 flex-col gap-1">
        <label className="text-sm font-medium text-foreground">{label}</label>
        {hint ? (
          <p className="text-sm font-normal leading-snug text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
      <div className="flex flex-1 items-end justify-end">{children}</div>
    </div>
  );
}
