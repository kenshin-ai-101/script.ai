import Image from "next/image";
import { ASSETS } from "@/lib/constants";

type LogoProps = {
  size?: number;
  className?: string;
  priority?: boolean;
  /** Show “Laper” wordmark beside the mark (header / footer). */
  showWordmark?: boolean;
  wordmarkClassName?: string;
};

/**
 * Laper brand mark. Uses a local SVG because Next.js image optimization
 * returns 400 for remote SVG URLs on imagedelivery.net.
 */
export function Logo({
  size = 28,
  className = "",
  priority,
  showWordmark = false,
  wordmarkClassName = "",
}: LogoProps) {
  const mark = (
    <Image
      src={ASSETS.logo}
      alt={showWordmark ? "" : "Laper"}
      width={size}
      height={size}
      className={className}
      priority={priority}
      unoptimized
    />
  );

  if (!showWordmark) return mark;

  return (
    <span className="inline-flex items-center gap-2">
      {mark}
      <span
        className={`font-semibold text-foreground ${wordmarkClassName}`.trim()}
      >
        Laper
      </span>
    </span>
  );
}
