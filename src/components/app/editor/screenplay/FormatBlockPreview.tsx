"use client";

import {
  AsianActionMarker,
  AsianDialogueMarker,
} from "@/components/app/editor/screenplay/asian-block-icons";
import { getBlockPreviewLayout } from "@/components/app/editor/screenplay/block-layout";
import { useScriptFormat } from "@/components/app/editor/screenplay/ScriptFormatContext";
import type { ScreenplayElementType } from "@/types/slate-screenplay";

type FormatBlockPreviewProps = {
  type: ScreenplayElementType;
  active: boolean;
};

/** Miniature block layout — mirrors ScreenplayElement typography in the format bar. */
export function FormatBlockPreview({ type, active }: FormatBlockPreviewProps) {
  const scriptFormat = useScriptFormat();
  const layout = getBlockPreviewLayout(type, scriptFormat);
  const barColor = active ? "bg-foreground" : "bg-foreground/45";

  return (
    <div className="relative mx-auto h-7 w-[2.75rem] shrink-0" aria-hidden>
      {layout.showActionMarker ? (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 scale-[0.72]">
          <AsianActionMarker />
        </span>
      ) : null}
      {layout.showDialogueMarker ? (
        <span className="absolute left-[3px] top-1/2 -translate-y-1/2 scale-[0.68]">
          <AsianDialogueMarker />
        </span>
      ) : null}
      {layout.showParentheses ? (
        <>
          <span
            className={[
              "absolute bottom-[2px] left-[16%] text-[8px] leading-none",
              active ? "text-foreground/70" : "text-foreground/35",
            ].join(" ")}
          >
            (
          </span>
          <span
            className={[
              "absolute bottom-[2px] right-[16%] text-[8px] leading-none",
              active ? "text-foreground/70" : "text-foreground/35",
            ].join(" ")}
          >
            )
          </span>
        </>
      ) : null}
      <div className="absolute inset-x-0 top-[5px] h-[14px]">
        {layout.bars.map((bar, index) => (
          <span
            key={index}
            className={[
              "absolute rounded-full",
              barColor,
              bar.faded ? "!opacity-50" : "",
              bar.borderLeft ? "border-l border-current" : "",
            ].join(" ")}
            style={{
              left: bar.left,
              right: bar.right,
              width: bar.width,
              height: bar.height,
              top: `${index * 5}px`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
