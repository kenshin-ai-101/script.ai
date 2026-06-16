import type { ReactNode } from "react";

type SettingsPanelContentProps = {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
};

/** Production `fc` panel — scrollable content with page title. */
export function SettingsPanelContent({
  title,
  children,
  footer,
}: SettingsPanelContentProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-6 py-6">
          <h3 className="mb-6 text-xl font-semibold text-foreground">{title}</h3>
          {children}
        </div>
      </div>
      {footer ? (
        <div className="shrink-0 border-t border-border bg-background px-6 py-4">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
