"use client";

import type { RenderElementProps } from "slate-react";

import { BLOCK_CLASS } from "@/components/app/editor/screenplay/block-styles";
import type { ScreenplayElementType } from "@/types/slate-screenplay";

export function ScreenplayElement({
  attributes,
  children,
  element,
}: RenderElementProps) {
  const type = (element.type ?? "action") as ScreenplayElementType;
  const className = BLOCK_CLASS[type] ?? BLOCK_CLASS.action;

  return (
    <div {...attributes} className={className} data-block-type={type}>
      {children}
    </div>
  );
}
