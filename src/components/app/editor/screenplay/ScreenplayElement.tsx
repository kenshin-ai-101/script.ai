"use client";

import type { CSSProperties, ReactNode } from "react";
import type { RenderElementProps } from "slate-react";

import {
  AsianActionMarker,
  AsianDialogueMarker,
} from "@/components/app/editor/screenplay/asian-block-icons";
import { getBlockInlineStyle } from "@/components/app/editor/screenplay/block-layout";
import {
  BLOCK_BASE,
  BLOCK_SELECTABLE,
} from "@/components/app/editor/screenplay/block-styles";
import { CharacterBlockMenu } from "@/components/app/editor/screenplay/CharacterBlockMenu";
import { SceneHeadingControls } from "@/components/app/editor/screenplay/SceneHeadingControls";
import { useScriptFormat } from "@/components/app/editor/screenplay/ScriptFormatContext";
import type { LoroCharacter, LoroLocation } from "@/lib/laper-loro";
import type { ScreenplayElement as ScreenplayElementNode } from "@/types/slate-screenplay";
import type { ScreenplayElementType } from "@/types/slate-screenplay";

function joinClasses(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function Block({
  attributes,
  children,
  type,
  className,
  style,
  wrapParenthetical,
}: {
  attributes: RenderElementProps["attributes"];
  children: ReactNode;
  type: ScreenplayElementType;
  className: string;
  style?: CSSProperties;
  wrapParenthetical?: boolean;
}) {
  return (
    <div
      {...attributes}
      className={className}
      style={style}
      data-block-type={type}
    >
      {wrapParenthetical ? (
        <>
          <span contentEditable={false}>(</span>
          {children}
          <span contentEditable={false}>)</span>
        </>
      ) : (
        children
      )}
    </div>
  );
}


type ScreenplayElementProps = RenderElementProps & {
  characters?: LoroCharacter[];
  locations?: LoroLocation[];
  onCreateLocation?: (name: string) => LoroLocation | null;
};

/** Format-aware screenplay block renderer — aligned with production mention-kit. */
export function ScreenplayElement({
  attributes,
  children,
  element,
  characters = [],
  locations = [],
  onCreateLocation,
}: ScreenplayElementProps) {
  const block = element as ScreenplayElementNode;
  const scriptFormat = useScriptFormat();
  const isAsian = scriptFormat === "asian";
  const type = (element.type ?? "action") as ScreenplayElementType;
  const blockStyle = getBlockInlineStyle(type, scriptFormat);

  switch (type) {
    case "scene_heading":
      return (
        <Block
          attributes={attributes}
          type={type}
          className={joinClasses(
            BLOCK_SELECTABLE,
            "flex flex-col gap-0 font-bold first:mt-0 mt-[18pt]",
            isAsian ? "text-left" : "text-left uppercase",
          )}
        >
          <SceneHeadingControls
            element={block}
            locations={locations}
            onCreateLocation={onCreateLocation ?? (() => null)}
          />
          <span className="hidden">{children}</span>
        </Block>
      );

    case "action":
      return (
        <Block
          attributes={attributes}
          type={type}
          className={joinClasses(BLOCK_BASE, "text-left")}
          style={blockStyle}
        >
          {isAsian ? (
            <>
              <span
                contentEditable={false}
                className="absolute select-none"
                style={{
                  left: "12px",
                  top: "calc(50% - 3px)",
                  transform: "translateY(-50%)",
                }}
              >
                <AsianActionMarker />
              </span>
              {children}
            </>
          ) : (
            children
          )}
        </Block>
      );

    case "character":
      return (
        <Block
          attributes={attributes}
          type={type}
          className={joinClasses(
            BLOCK_SELECTABLE,
            "flex flex-col items-center gap-0",
            isAsian
              ? "text-left font-bold mb-0"
              : "text-center uppercase",
          )}
        >
          <CharacterBlockMenu element={block} characters={characters} />
          <div className="min-h-[1em] w-full">{children}</div>
        </Block>
      );

    case "dialogue":
      return (
        <Block
          attributes={attributes}
          type={type}
          className={joinClasses(BLOCK_BASE, "text-left", isAsian && "mt-0")}
          style={blockStyle}
        >
          {isAsian ? (
            <>
              <span
                contentEditable={false}
                className="absolute select-none"
                style={{
                  left: "15.5px",
                  top: "calc(50% - 6px)",
                  transform: "translateY(-50%)",
                }}
              >
                <AsianDialogueMarker />
              </span>
              {children}
            </>
          ) : (
            children
          )}
        </Block>
      );

    case "parenthetical":
      return (
        <Block
          attributes={attributes}
          type={type}
          className={joinClasses(
            BLOCK_BASE,
            isAsian ? "text-left" : "text-center",
            "italic opacity-50 [&_br]:hidden",
          )}
          style={blockStyle}
          wrapParenthetical
        >
          {children}
        </Block>
      );

    case "transition":
      return (
        <Block
          attributes={attributes}
          type={type}
          className={joinClasses(BLOCK_SELECTABLE, "text-right uppercase")}
        >
          {children}
        </Block>
      );

    case "shot":
      return (
        <Block attributes={attributes} type={type} className={joinClasses(BLOCK_BASE, "text-left")}>
          {children}
        </Block>
      );

    case "comment":
      return (
        <Block
          attributes={attributes}
          type={type}
          className={joinClasses(
            BLOCK_BASE,
            "text-left italic text-muted-foreground/60 border-l-2 border-current pl-3",
          )}
          style={blockStyle}
        >
          {children}
        </Block>
      );

    case "subtitle":
      return (
        <Block
          attributes={attributes}
          type={type}
          className={joinClasses(
            BLOCK_BASE,
            "font-bold italic",
            isAsian ? "text-left" : "text-center uppercase",
          )}
          style={blockStyle}
        >
          {children}
        </Block>
      );

    default:
      return (
        <Block attributes={attributes} type={type} className={joinClasses(BLOCK_BASE, "text-left")}>
          {children}
        </Block>
      );
  }
}
