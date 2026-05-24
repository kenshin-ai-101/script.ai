"use client";

import { Pencil } from "lucide-react";

import { formatBeatRulerLabel } from "@/lib/beat-board-labels";
import { MEMO_CARD_WIDTH } from "@/lib/beat-memo-layout";
import type { LoroInspirationCard } from "@/lib/laper-loro";

type BeatMemoCardProps = {
  card: LoroInspirationCard;
  left: number;
  top: number;
  accentColor: string;
  editLabel: string;
  emptyLabel: string;
  dragging?: boolean;
  onEdit: () => void;
  onPointerDown?: (event: React.PointerEvent<HTMLDivElement>) => void;
};

/** Production-style memo card with timestamp badge and edit action. */
export function BeatMemoCard({
  card,
  left,
  top,
  accentColor,
  editLabel,
  emptyLabel,
  dragging = false,
  onEdit,
  onPointerDown,
}: BeatMemoCardProps) {
  const memo = card.inspirations[0];
  const content = memo?.content?.trim() || emptyLabel;
  const hasContent = Boolean(memo?.content?.trim());
  const extraCount = Math.max(0, card.inspirations.length - 1);

  return (
    <div
      data-memo-card="true"
      className={[
        "absolute z-10 flex select-none flex-col rounded-2xl border border-[#e4e8e6] bg-[#fffefb] text-left shadow-[0_4px_14px_rgba(15,23,42,0.08)] transition-shadow",
        dragging
          ? "scale-[0.98] shadow-[0_10px_24px_rgba(15,23,42,0.14)]"
          : "hover:shadow-[0_8px_22px_rgba(15,23,42,0.12)]",
      ].join(" ")}
      style={{
        left,
        top,
        width: MEMO_CARD_WIDTH,
        borderTopWidth: 3,
        borderTopColor: accentColor,
      }}
      onPointerDown={onPointerDown}
    >
      <MemoCardBadge timestamp={card.timestamp ?? 0} />

      <div className="min-h-[72px] px-4 pb-2 pt-12">
        <p
          className={[
            "line-clamp-3 text-sm leading-snug",
            hasContent ? "text-[#39433f]" : "italic text-[#89928e]/80",
          ].join(" ")}
        >
          {content}
        </p>
        {extraCount > 0 ? (
          <p className="mt-2 text-[11px] tabular-nums text-[#89928e]">
            +{extraCount}
          </p>
        ) : null}
      </div>

      <div className="px-3 pb-3 pt-1" data-no-drag="true">
        <button
          type="button"
          data-memo-action="edit"
          onClick={(event) => {
            event.stopPropagation();
            onEdit();
          }}
          onPointerDown={(event) => event.stopPropagation()}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#e4e8e6] bg-[#f4f6f5] text-[12px] font-medium text-[#39433f] transition-colors hover:bg-[#eef1ef]"
        >
          <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
          {editLabel}
        </button>
      </div>
    </div>
  );
}

function MemoCardBadge({ timestamp }: { timestamp: number }) {
  return (
    <div className="absolute left-3 top-3 z-10 inline-flex h-6 items-center rounded-full border border-[#e4e8e6]/80 bg-[#fcfdfc] px-2.5">
      <span className="font-mono text-[11px] font-medium tabular-nums text-[#171a19]">
        {formatBeatRulerLabel(Math.round(timestamp), false)}
      </span>
    </div>
  );
}
