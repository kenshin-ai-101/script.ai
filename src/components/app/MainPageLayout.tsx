"use client";

import type { ReactNode } from "react";

type MainPageLayoutProps = {
  title: string;
  headerRight?: ReactNode;
  children: ReactNode;
};

/** Production list-page shell (`gk` / MainPageLayout). */
export function MainPageLayout({
  title,
  headerRight,
  children,
}: MainPageLayoutProps) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between px-6 py-3 md:px-8">
        <h1 className="text-lg font-normal leading-none text-foreground">
          {title}
        </h1>
        {headerRight ? (
          <div className="flex items-center gap-2">{headerRight}</div>
        ) : null}
      </div>
      <div className="h-px w-full shrink-0 bg-border" />
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 pt-6 md:px-8">
        {children}
      </div>
    </div>
  );
}
