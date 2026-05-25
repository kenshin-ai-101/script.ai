import type { CSSProperties } from "react";

import type { ScriptFormat } from "@/lib/project-script-ui";
import type { ScreenplayElementType } from "@/types/slate-screenplay";

export type BlockPreviewBar = {
  left?: string;
  right?: string;
  width?: string;
  height?: number;
  faded?: boolean;
  borderLeft?: boolean;
};

export type BlockPreviewLayout = {
  showActionMarker: boolean;
  showDialogueMarker: boolean;
  showParentheses: boolean;
  bars: BlockPreviewBar[];
};

const H = 2;
const HB = 3;

function bar(
  partial: BlockPreviewBar,
  overrides?: Partial<BlockPreviewBar>,
): BlockPreviewBar {
  return { height: H, ...partial, ...overrides };
}

/** Hollywood / Asian padding and margins for screenplay blocks (production mention-kit). */
export function getBlockInlineStyle(
  type: ScreenplayElementType,
  format: ScriptFormat,
): CSSProperties | undefined {
  const isAsian = format === "asian";

  switch (type) {
    case "action":
      return isAsian ? { paddingLeft: "32px" } : undefined;
    case "dialogue":
      return isAsian
        ? { paddingLeft: "32px" }
        : { paddingLeft: "19.1%", paddingRight: "19.1%" };
    case "parenthetical":
      return isAsian ? undefined : { paddingLeft: "25%", paddingRight: "25%" };
    case "comment":
      return isAsian ? { paddingLeft: "44px" } : undefined;
    case "subtitle":
      return isAsian
        ? { paddingLeft: "32px" }
        : { paddingLeft: "25%", paddingRight: "25%" };
    default:
      return undefined;
  }
}

/** Miniature bar positions for FormatBlockPreview — mirrors getBlockInlineStyle. */
export function getBlockPreviewLayout(
  type: ScreenplayElementType,
  format: ScriptFormat,
): BlockPreviewLayout {
  const isAsian = format === "asian";
  const empty: BlockPreviewLayout = {
    showActionMarker: false,
    showDialogueMarker: false,
    showParentheses: false,
    bars: [],
  };

  switch (type) {
    case "scene_heading":
      return {
        ...empty,
        bars: [bar({ left: "0", width: "100%", height: HB })],
      };

    case "action":
      return {
        ...empty,
        showActionMarker: isAsian,
        bars: isAsian
          ? [
              bar({ left: "30%", width: "68%" }),
              bar({ left: "30%", width: "52%", faded: true }),
            ]
          : [
              bar({ left: "0", width: "100%" }),
              bar({ left: "0", width: "78%", faded: true }),
            ],
      };

    case "character":
      return {
        ...empty,
        bars: isAsian
          ? [bar({ left: "0", width: "58%", height: HB })]
          : [bar({ left: "24%", width: "52%", height: HB })],
      };

    case "parenthetical":
      return {
        ...empty,
        showParentheses: true,
        bars: isAsian
          ? [bar({ left: "0", width: "42%", faded: true })]
          : [bar({ left: "31%", width: "38%", faded: true })],
      };

    case "dialogue":
      return {
        ...empty,
        showDialogueMarker: isAsian,
        bars: isAsian
          ? [bar({ left: "30%", width: "66%" })]
          : [bar({ left: "19%", width: "62%" })],
      };

    case "transition":
      return {
        ...empty,
        bars: [bar({ right: "0", width: "58%", height: HB })],
      };

    case "comment":
      return {
        ...empty,
        bars: [
          bar({
            left: isAsian ? "18%" : "6%",
            width: isAsian ? "68%" : "76%",
            borderLeft: true,
            faded: true,
          }),
        ],
      };

    case "subtitle":
      return {
        ...empty,
        bars: isAsian
          ? [bar({ left: "30%", width: "58%", height: HB })]
          : [bar({ left: "26%", width: "48%", height: HB })],
      };

    case "shot":
      return {
        ...empty,
        bars: [
          bar({ left: "0", width: "88%" }),
          bar({ left: "0", width: "62%", faded: true }),
        ],
      };

    default:
      return {
        ...empty,
        bars: [bar({ left: "0", width: "80%" })],
      };
  }
}
