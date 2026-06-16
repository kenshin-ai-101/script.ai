import type { Descendant } from "slate";

import { isSceneId, parseSceneHeading } from "@laper/loro";

import type { ToolScriptNode } from "./types";

function newBlockId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  }
  return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function withStableBlockId(node: Descendant): Descendant {
  if (!node || typeof node !== "object" || !("type" in node)) return node;
  const block = node as Descendant & { id?: string };
  if (typeof block.id === "string" && block.id.trim()) return node;
  return { ...block, id: newBlockId() } as unknown as Descendant;
}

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
  let block: Descendant;
  switch (node.nodetype) {
    case "scene_heading":
      block = {
        type: "scene_heading",
        ...(node.scene_id && isSceneId(node.scene_id)
          ? { sceneId: node.scene_id }
          : {}),
        ...(node.location_id ? { locationId: node.location_id } : {}),
        children: [{ text: sceneHeadingText(node) }],
      } as Descendant;
      break;
    case "action":
      block = {
        type: "action",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
      break;
    case "character":
      block = {
        type: "character",
        ...(node.character_id ? { characterId: node.character_id } : {}),
        children: [{ text: (node.character_name ?? "").trim().toUpperCase() }],
      } as Descendant;
      break;
    case "dialogue":
      block = {
        type: "dialogue",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
      break;
    case "parenthetical":
      block = {
        type: "parenthetical",
        children: [{ text: wrapParenthetical(node.content ?? "") }],
      } as Descendant;
      break;
    case "transition": {
      const label = (node.transition_type ?? "CUT TO").replace(/_/g, " ");
      block = {
        type: "transition",
        children: [{ text: label }],
      } as Descendant;
      break;
    }
    case "subtitle":
      block = {
        type: "subtitle",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
      break;
    case "shot":
      block = {
        type: "shot",
        children: [{ text: node.content ?? node.shot_label ?? "" }],
      } as Descendant;
      break;
    case "comment":
      block = {
        type: "comment",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
      break;
    case "general":
    default:
      block = {
        type: "general",
        children: [{ text: node.content ?? "" }],
      } as Descendant;
  }
  return withStableBlockId(block);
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
