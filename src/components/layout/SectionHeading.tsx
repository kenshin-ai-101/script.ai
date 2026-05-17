import type { ReactNode } from "react";

type SectionHeadingProps = {
  title: string;
  subtitle?: string;
  /** Default mb-4 md:mb-6; pricing uses mb-8 md:mb-14 */
  spacing?: "default" | "pricing";
  className?: string;
  subtitleClassName?: string;
};

export function SectionHeading({
  title,
  subtitle,
  spacing = "default",
  className = "",
  subtitleClassName = "",
}: SectionHeadingProps) {
  const titleMb =
    spacing === "pricing"
      ? "mb-8 md:mb-14"
      : "mb-4 md:mb-6";

  return (
    <header className={className}>
      <h2
        className={`text-xl font-normal leading-snug tracking-[-1.25%] text-foreground md:text-2xl ${titleMb}`}
      >
        {title}
      </h2>
      {subtitle ? (
        <p
          className={`text-sm font-normal leading-normal tracking-[0.5%] text-muted-foreground md:text-base ${subtitleClassName}`}
        >
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}
