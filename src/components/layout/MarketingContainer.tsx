import type { ReactNode } from "react";

/** Matches laper.ai landing: max-w-7xl mx-auto px-4 md:px-12 */
export function MarketingContainer({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-7xl px-4 md:px-12 ${className}`}>
      {children}
    </div>
  );
}
