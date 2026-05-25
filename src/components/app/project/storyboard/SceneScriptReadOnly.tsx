"use client";

import { useCallback, useMemo } from "react";
import { createEditor, type Descendant } from "slate";
import { Editable, Slate, withReact } from "slate-react";

import { ScreenplayElement } from "@/components/app/editor/screenplay/ScreenplayElement";
import type { ScriptFormat } from "@/lib/project-script-ui";

type SceneScriptReadOnlyProps = {
  nodes: Descendant[];
  scriptFormat?: ScriptFormat;
};

const EMPTY_NODE: Descendant[] = [{ type: "action", children: [{ text: "" }] }];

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

  const renderElement = useCallback(
    (props: Parameters<typeof ScreenplayElement>[0]) => (
      <ScreenplayElement {...props} />
    ),
    [],
  );

  const typography =
    scriptFormat === "asian"
      ? "relative z-10 min-h-full pb-16 pl-16 pr-12 font-screenplay text-[11pt] leading-[1.5] outline-none md:pl-24 md:pr-20 lg:pl-32 lg:pr-28 [&>*:first-child]:mt-8 [&_button]:pointer-events-none [&_button]:cursor-default"
      : "relative z-10 min-h-full pb-16 pl-16 pr-12 font-screenplay text-[12pt] leading-[1.35] outline-none md:pl-24 md:pr-20 lg:pl-32 lg:pr-28 [&>*:first-child]:mt-8 [&_button]:pointer-events-none [&_button]:cursor-default";

  return (
    <Slate key={slateKey} editor={editor} initialValue={value} onChange={() => undefined}>
      <Editable
        className={typography}
        readOnly
        renderElement={renderElement}
        spellCheck={false}
      />
    </Slate>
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
