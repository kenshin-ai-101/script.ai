"use client";

import { useCallback, useMemo } from "react";
import { createEditor, Element, type Descendant } from "slate";
import { Editable, Slate, withReact, type RenderElementProps } from "slate-react";

import { ScreenplayElement } from "@/components/app/editor/screenplay/ScreenplayElement";
import { ScreenplayMention } from "@/components/app/editor/screenplay/ScreenplayMention";
import {
  SCRIPT_FONT_FAMILY,
  ScriptFormatProvider,
} from "@/components/app/editor/screenplay/ScriptFormatContext";
import type { ScriptFormat } from "@/lib/project-script-ui";

type SceneScriptReadOnlyProps = {
  nodes: Descendant[];
  scriptFormat?: ScriptFormat;
};

const EMPTY_NODE: Descendant[] = [{ type: "action", children: [{ text: "" }] }];

const READONLY_SURFACE_CLASS =
  "relative z-10 min-h-full pb-16 pl-16 pr-12 md:pl-24 md:pr-20 lg:pl-32 lg:pr-28 outline-none [&>*:first-child]:mt-8 [&_button]:pointer-events-none [&_button]:cursor-default";

/** Read-only screenplay page — matches production ScriptReadOnlyModal typography. */
export function SceneScriptReadOnly({
  nodes,
  scriptFormat = "hollywood",
}: SceneScriptReadOnlyProps) {
  const value = nodes.length ? nodes : EMPTY_NODE;
  const slateKey = useMemo(
    () => value.map((node) => extractNodeKey(node)).join("|"),
    [value],
  );
  const editor = useMemo(() => withReact(createEditor()), [slateKey]);

  const renderElement = useCallback((props: RenderElementProps) => {
    if (Element.isElement(props.element) && props.element.type === "mention") {
      return <ScreenplayMention {...props} />;
    }
    return <ScreenplayElement {...props} />;
  }, []);

  return (
    <ScriptFormatProvider value={scriptFormat}>
      <Slate
        key={slateKey}
        editor={editor}
        initialValue={value}
        onChange={() => undefined}
      >
        <Editable
          className={READONLY_SURFACE_CLASS}
          style={{ fontFamily: SCRIPT_FONT_FAMILY }}
          readOnly
          renderElement={renderElement}
          spellCheck={false}
        />
      </Slate>
    </ScriptFormatProvider>
  );
}

function extractNodeKey(node: Descendant): string {
  if (!("type" in node)) return "text";
  const text =
    "children" in node
      ? node.children
          .map((child) => ("text" in child ? child.text : ""))
          .join("")
      : "";
  return `${node.type}:${text}`;
}
