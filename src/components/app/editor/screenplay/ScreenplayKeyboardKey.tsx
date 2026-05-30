import type { ReactNode } from "react";

type ScreenplayKeyboardKeyProps = {
  children: ReactNode;
  /** Use tabular nums for Tab / Enter labels (production KeyboardKey). */
  isNumber?: boolean;
  className?: string;
};

/** Pill kbd chip — production `KeyboardKey` / `Jn` in mention-kit. */
export function ScreenplayKeyboardKey({
  children,
  isNumber = false,
  className,
}: ScreenplayKeyboardKeyProps) {
  return (
    <div
      className={[
        "inline-flex h-6 items-center rounded-full border border-border/80 bg-background px-1.5 shadow-glass",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        className={[
          "inline-flex items-center gap-1.5 text-xs leading-none text-foreground",
          isNumber ? "font-number" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </span>
    </div>
  );
}
