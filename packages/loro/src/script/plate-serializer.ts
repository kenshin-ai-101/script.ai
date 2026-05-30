import type { Descendant } from "slate";

import { extractPlateText, createDefaultPlateRoot, plainTextToPlateRoot } from "./plate-text";

type PlateNode = {
  type?: string;
  children?: PlateNode[];
  text?: string;
  key?: string;
  value?: string;
  tipType?: string;
  attributes?: Record<string, unknown>;
  attrs?: Record<string, unknown>;
};

function plateNodeToDescendant(node: PlateNode): Descendant {
  if (typeof node.text === "string") {
    return { text: node.text };
  }

  if (node.type === "mention") {
    const key = String(node.key ?? node.attributes?.key ?? "");
    const value = String(
      node.value ?? node.attributes?.value ?? node.attributes?.name ?? "",
    );
    return {
      type: "mention",
      key,
      value,
      children: [{ text: "" }],
    } as Descendant;
  }

  if (node.type === "tips") {
    const tipType =
      typeof node.attributes?.tipType === "string"
        ? node.attributes.tipType
        : typeof (node as { tipType?: string }).tipType === "string"
          ? (node as { tipType: string }).tipType
          : "tab";
    return {
      type: "tips",
      tipType,
      children: [{ text: "" }],
    } as Descendant;
  }

  const type = node.type ?? "paragraph";
  const rawChildren = node.children ?? [{ text: "" }];
  const children: Descendant[] = rawChildren.map((child) => {
    if (typeof child.text === "string") {
      return { text: child.text };
    }
    if (child.type === "mention") {
      return plateNodeToDescendant(child);
    }
    if (child.type) {
      return { text: extractPlateText(child) };
    }
    return { text: "" };
  });

  if (children.length === 0) {
    children.push({ text: "" });
  }

  const attrs = node.attributes ?? node.attrs;
  const sceneId =
    type === "scene_heading" &&
    attrs &&
    typeof attrs === "object" &&
    typeof attrs.sceneId === "string"
      ? attrs.sceneId
      : undefined;
  const locationId =
    type === "scene_heading" &&
    attrs &&
    typeof attrs === "object" &&
    typeof attrs.locationId === "string"
      ? attrs.locationId
      : undefined;
  const locationType =
    type === "scene_heading" &&
    attrs &&
    typeof attrs === "object" &&
    typeof attrs.locationType === "string"
      ? attrs.locationType
      : undefined;
  const timeOfDay =
    type === "scene_heading" &&
    attrs &&
    typeof attrs === "object" &&
    typeof attrs.timeOfDay === "string"
      ? attrs.timeOfDay
      : undefined;

  const characterId =
    type === "character" &&
    attrs &&
    typeof attrs === "object" &&
    typeof attrs.characterId === "string"
      ? attrs.characterId
      : undefined;

  if (sceneId || locationId || locationType || timeOfDay || characterId) {
    return {
      type,
      ...(sceneId ? { sceneId } : {}),
      ...(locationId ? { locationId } : {}),
      ...(locationType ? { locationType } : {}),
      ...(timeOfDay ? { timeOfDay } : {}),
      ...(characterId ? { characterId } : {}),
      children,
    } as Descendant;
  }

  return { type, children } as Descendant;
}

function plateRootChildren(plate: unknown): PlateNode[] | null {
  if (!plate || typeof plate !== "object") return null;
  if (Array.isArray(plate)) {
    return plate as PlateNode[];
  }
  const root = plate as PlateNode;
  if (root.type && root.type !== "root" && Array.isArray(root.children)) {
    return [root];
  }
  if (Array.isArray(root.children)) {
    return root.children;
  }
  return null;
}

function emptySlateValue(): Descendant[] {
  return plateToSlateValue(createDefaultPlateRoot());
}

export function plateToSlateValue(plate: unknown): Descendant[] {
  const children = plateRootChildren(plate);
  if (!children || children.length === 0) {
    return emptySlateValue();
  }
  return children.map(plateNodeToDescendant);
}

function descendantToPlate(node: Descendant): PlateNode {
  if ("text" in node && typeof node.text === "string") {
    return { text: node.text };
  }
  const element = node as Descendant & {
    type: string;
    children: Descendant[];
    sceneId?: string;
    locationId?: string;
    locationType?: string;
    timeOfDay?: string;
    characterId?: string;
    key?: string;
    value?: string;
  };

  if (element.type === "mention") {
    return {
      type: "mention",
      key: element.key,
      value: element.value,
      children: [{ text: "" }],
    };
  }

  if (element.type === "tips") {
    return {
      type: "tips",
      tipType: (element as { tipType?: string }).tipType ?? "tab",
      children: [{ text: "" }],
    };
  }

  const plate: PlateNode = {
    type: element.type,
    children: (element.children ?? [{ text: "" }]).map(descendantToPlate),
  };
  const attributes: Record<string, unknown> = {};
  if (element.type === "scene_heading" && element.sceneId) {
    attributes.sceneId = element.sceneId;
  }
  if (element.type === "scene_heading" && element.locationId) {
    attributes.locationId = element.locationId;
  }
  if (element.type === "scene_heading" && element.locationType) {
    attributes.locationType = element.locationType;
  }
  if (element.type === "scene_heading" && element.timeOfDay) {
    attributes.timeOfDay = element.timeOfDay;
  }
  if (element.type === "character" && element.characterId) {
    attributes.characterId = element.characterId;
  }
  if (Object.keys(attributes).length > 0) {
    plate.attributes = attributes;
  }
  return plate;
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
