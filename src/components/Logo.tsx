import Image from "next/image";
import { ASSETS } from "@/lib/constants";

type LogoProps = {
  size?: number;
  className?: string;
  priority?: boolean;
};

/**
 * Laper brand mark. Uses a local SVG because Next.js image optimization
 * returns 400 for remote SVG URLs on imagedelivery.net.
 */
export function Logo({ size = 28, className = "", priority }: LogoProps) {
  return (
    <Image
      src={ASSETS.logo}
      alt="Laper"
      width={size}
      height={size}
      className={className}
      priority={priority}
      unoptimized
    />
  );
}
