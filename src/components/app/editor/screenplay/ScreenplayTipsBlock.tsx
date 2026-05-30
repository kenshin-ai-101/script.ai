"use client";

import type { RenderElementProps } from "slate-react";

import { ScreenplayKeyboardKey } from "@/components/app/editor/screenplay/ScreenplayKeyboardKey";
import { useDictionary } from "@/i18n/dictionary-context";
import type { ScreenplayTips } from "@/types/slate-screenplay";

type ScreenplayTipType = NonNullable<ScreenplayTips["tipType"]>;

/** Onboarding keyboard hint row (production `L.TIPS` void block). */
export function ScreenplayTipsBlock({
  attributes,
  children,
  element,
}: RenderElementProps) {
  const { dict } = useDictionary();
  const tips = dict.app.editor.tips;
  const tip = element as ScreenplayTips;
  const tipType = (tip.tipType ?? "tab") as ScreenplayTipType;
  const isMention = tipType === "mention";

  return (
    <div
      {...attributes}
      contentEditable={false}
      className={[
        "w-full select-none py-1.5",
        isMention ? "mb-4 border-b border-border/30 pb-3" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-block-type="tips"
    >
      <span className="hidden">{children}</span>
      <div className="flex items-center gap-2 text-muted-foreground/60">
        {tipType === "tab" ? (
          <>
            <ScreenplayKeyboardKey isNumber>Tab</ScreenplayKeyboardKey>
            <span className="text-[0.85em]">{tips.switchFormat}</span>
          </>
        ) : null}
        {tipType === "enter" ? (
          <>
            <ScreenplayKeyboardKey isNumber>Enter</ScreenplayKeyboardKey>
            <span className="text-[0.85em]">{tips.newLine}</span>
          </>
        ) : null}
        {tipType === "mention" ? (
          <>
            <ScreenplayKeyboardKey>@</ScreenplayKeyboardKey>
            <span className="text-[0.85em]">{tips.mentionCharacter}</span>
          </>
        ) : null}
      </div>
    </div>
  );
}
