import type { Descendant } from "slate";

import { plainTextToPlateRoot } from "./plate-text";

type PlateNode = {
  type?: string;
  children?: PlateNode[];
  text?: string;
};

function plateNodeToDescendant(node: PlateNode): Descendant {
  if (typeof node.text === "string") {
    return { text: node.text };
  }
  const type = node.type ?? "paragraph";
  const children = (node.children ?? [{ text: "" }]).map(plateNodeToDescendant);
  return { type, children } as Descendant;
}

function emptySlateValue(): Descendant[] {
  return plateToSlateValue(plainTextToPlateRoot(""));
}

export function plateToSlateValue(plate: unknown): Descendant[] {
  if (!plate || typeof plate !== "object") {
    return emptySlateValue();
  }
  const root = plate as PlateNode;
  const children = root.children ?? [];
  if (children.length === 0) {
    return emptySlateValue();
  }
  return children.map(plateNodeToDescendant);
}

function descendantToPlate(node: Descendant): PlateNode {
  if ("text" in node && typeof node.text === "string") {
    return { text: node.text };
  }
  const element = node as Descendant & { type: string; children: Descendant[] };
  return {
    type: element.type,
    children: (element.children ?? [{ text: "" }]).map(descendantToPlate),
  };
}

export function slateValueToPlateRoot(nodes: Descendant[]) {
  return {
    type: "root",
    children: nodes.map(descendantToPlate),
  };
}

export function plainTextToSlateValue(text: string): Descendant[] {
  return plateToSlateValue(plainTextToPlateRoot(text));
}
