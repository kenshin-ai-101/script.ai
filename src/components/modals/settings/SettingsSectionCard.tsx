import type { ReactNode } from "react";

type SettingsSectionCardProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  variant?: "normal" | "danger";
  maxHeight?: number;
};

export function SettingsSectionCard({
  title,
  description,
  action,
  children,
  variant = "normal",
  maxHeight,
}: SettingsSectionCardProps) {
  return (
    <div className="flex flex-col gap-0 rounded-2xl bg-muted p-1 shadow-[var(--shadow-inset)]">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex flex-col gap-1">
          <h3
            className={`text-sm font-medium ${
              variant === "danger" ? "text-error" : "text-foreground"
            }`}
          >
            {title}
          </h3>
          {description ? (
            <p className="text-sm font-normal leading-snug text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div
        className="flex flex-col rounded-xl bg-background shadow-[var(--shadow-card)]"
        style={
          maxHeight
            ? { maxHeight: `${maxHeight}px`, overflowY: "auto" }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}
