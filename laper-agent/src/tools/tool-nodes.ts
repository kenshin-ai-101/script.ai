import type { Descendant } from "slate";

import { isSceneId, parseSceneHeading } from "@laper/loro";

import type { ToolScriptNode } from "./types";

function sceneHeadingText(node: ToolScriptNode): string {
  if (node.nodetype !== "scene_heading") return "";
  const intExt = node.int_ext ?? "INT";
  const location = node.location_name?.trim() ?? "";
  const tod = node.time_of_day?.trim() ?? "DAY";
  return `${intExt}. ${location} - ${tod}`;
}

function wrapParenthetical(content: string): string {
  const t = content.trim();
  return t
    .replace(/^[（(]+/, "")
    .replace(/[）)]+$/, "")
    .trim();
}

/** Convert agent tool node payload to Slate descendants (production Zs). */
export function toolNodeToDescendant(node: ToolScriptNode): Descendant {
  switch (node.nodetype) {
    case "scene_heading":
      return {
        type: "scene_heading",
        ...(node.scene_id && isSceneId(node.scene_id)
          ? { sceneId: node.scene_id }
          : {}),
        ...(node.location_id ? { locationId: node.location_id } : {}),
        children: [{ text: sceneHeadingText(node) }],
      } as Descendant;
    case "action":
      return {
        type: "action",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
    case "character":
      return {
        type: "character",
        ...(node.character_id ? { characterId: node.character_id } : {}),
        children: [{ text: (node.character_name ?? "").trim().toUpperCase() }],
      } as Descendant;
    case "dialogue":
      return {
        type: "dialogue",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
    case "parenthetical":
      return {
        type: "parenthetical",
        children: [{ text: wrapParenthetical(node.content ?? "") }],
      } as Descendant;
    case "transition": {
      const label = (node.transition_type ?? "CUT TO").replace(/_/g, " ");
      return {
        type: "transition",
        children: [{ text: label }],
      } as Descendant;
    }
    case "subtitle":
      return {
        type: "subtitle",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
    case "shot":
      return {
        type: "shot",
        children: [{ text: node.content ?? node.shot_label ?? "" }],
      } as Descendant;
    case "comment":
      return {
        type: "comment",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
    case "general":
    default:
      return {
        type: "general",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
  }
}

/** Rebuild scene_heading text from attrs when patching. */
export function patchSceneHeadingFromAttrs(
  node: Descendant,
  attrs: Record<string, unknown>,
): Descendant {
  if (!node || typeof node !== "object" || !("type" in node)) return node;
  if ((node as { type?: string }).type !== "scene_heading") return node;

  const currentText =
    "children" in node && Array.isArray((node as { children: Descendant[] }).children)
      ? String((node as { children: { text?: string }[] }).children[0]?.text ?? "")
      : "";
  const parsed = parseSceneHeading(currentText);
  const intExt =
    typeof attrs.int_ext === "string"
      ? attrs.int_ext
      : typeof attrs.locationType === "string"
        ? attrs.locationType
        : parsed.locationType;
  const location =
    typeof attrs.location_name === "string"
      ? attrs.location_name
      : typeof attrs.locationName === "string"
        ? attrs.locationName
        : parsed.locationName;
  const tod =
    typeof attrs.time_of_day === "string"
      ? attrs.time_of_day
      : typeof attrs.timeOfDay === "string"
        ? attrs.timeOfDay
        : parsed.timeOfDay;

  return {
    type: "scene_heading",
    ...(("sceneId" in node ? { sceneId: (node as { sceneId?: string }).sceneId } : {}) as object),
    ...(("locationId" in node
      ? { locationId: (node as { locationId?: string }).locationId }
      : {}) as object),
    ...(typeof attrs.scene_id === "string" ? { sceneId: attrs.scene_id } : {}),
    ...(typeof attrs.sceneId === "string" ? { sceneId: attrs.sceneId } : {}),
    ...(typeof attrs.location_id === "string" ? { locationId: attrs.location_id } : {}),
    ...(typeof attrs.locationId === "string" ? { locationId: attrs.locationId } : {}),
    children: [{ text: `${intExt}. ${location} - ${tod}` }],
  } as Descendant;
}
