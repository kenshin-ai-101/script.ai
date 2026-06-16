"use client";

import { GiftDisplacementCard } from "./GiftDisplacementCard";

type GiftCardVisualProps = {
  title: string;
  price: number;
  imageSrc: string;
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
};

/** Production `_W` gift card — displacement image + label stack. */
export function GiftCardVisual({
  title,
  price,
  imageSrc,
  onClick,
  disabled = false,
  ariaLabel,
}: GiftCardVisualProps) {
  return (
    <GiftDisplacementCard
      width={260}
      height={360}
      image={imageSrc}
      baseFrequency={0.012}
      numOctaves={4}
      seed={4}
      maxDisplacement={350}
      movementBound={45}
      onClick={disabled ? undefined : onClick}
      ariaLabel={ariaLabel ?? title}
      className={disabled ? "pointer-events-none opacity-50" : ""}
    >
      <div className="flex flex-col gap-1 text-white drop-shadow-md">
        <span className="text-[0.625rem] font-medium uppercase leading-none tracking-[0.3em] opacity-80">
          Laper Gift Card
        </span>
        <h3 className="m-0 text-xl font-medium leading-tight">{title}</h3>
        <span className="font-number text-3xl font-light leading-tight">
          ${price}
        </span>
      </div>
    </GiftDisplacementCard>
  );
}
