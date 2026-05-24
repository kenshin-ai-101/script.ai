"use client";

/** Production scene visual cover: image when available, deep-green block otherwise. */
export function SceneBoardCardHeader({
  caption,
  timeShortLabel,
  sceneNumber,
  locationTypeLabel = "INT",
  imageUrl,
  variant = "card",
}: {
  caption: string;
  timeShortLabel: string;
  sceneNumber?: number;
  locationTypeLabel?: string;
  imageUrl?: string;
  variant?: "card" | "sheet";
}) {
  if (variant === "sheet") {
    return (
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 bg-[#2d4a3e] px-3 pr-10 text-white">
        <span className="min-w-0 truncate text-[12px] font-normal leading-none">
          {caption}
        </span>
        <span className="shrink-0 text-[12px] font-normal leading-none">
          {timeShortLabel}
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-[150px] shrink-0 overflow-hidden rounded-[20px] bg-[#496b43] text-white">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#597a51_0%,#46673f_48%,#36563a_100%)]" />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.12),rgba(0,0,0,0)_38%,rgba(0,0,0,0.22))]" />
      {sceneNumber != null ? (
        <span className="absolute left-3 top-3 inline-flex h-6 min-w-8 items-center justify-center rounded-full bg-white px-2 text-[11px] font-bold leading-none text-[#1d2521] shadow-sm">
          #{sceneNumber}
        </span>
      ) : null}
      <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold leading-none tracking-[0.02em] text-white/90">
            {locationTypeLabel}
          </p>
          <p className="mt-1 max-w-[210px] truncate text-[13px] font-bold leading-none text-white">
            {caption}
          </p>
        </div>
        <span className="shrink-0 text-[12px] font-semibold leading-none text-white">
          {timeShortLabel}
        </span>
      </div>
    </div>
  );
}
