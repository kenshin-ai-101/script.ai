/**
 * Production screenplay pagination (u5 / X$ / jfe in laper.ai bundle).
 * Lines per page: totalLines / 55, min 1/8 page per scene with content.
 * Per-block line count uses CJK-aware width (Cfe) and block-specific column widths (Y$).
 */

import { extractPlateText } from "../script/plate-text";

const BLOCK_NODE_NAMES = {
  scene_heading: "scene_heading",
  action: "action",
  character: "character",
  dialogue: "dialogue",
  parenthetical: "parenthetical",
  transition: "transition",
  shot: "shot",
  comment: "action",
  subtitle: "dialogue",
  paragraph: "paragraph",
  general: "action",
} as const;

type BlockNodeName = keyof typeof BLOCK_NODE_NAMES;

const LINE_WIDTH: Record<string, number> = {
  scene_heading: 61,
  action: 61,
  character: 35,
  dialogue: 35,
  parenthetical: 25,
  transition: 25,
  shot: 61,
  comment: 61,
  subtitle: 35,
  paragraph: 61,
};

const LINE_PADDING: Record<string, number> = {
  scene_heading: 1,
  action: 1,
  character: 0,
  dialogue: 1,
  parenthetical: 0,
  transition: 1,
  shot: 1,
  comment: 1,
  subtitle: 1,
  paragraph: 1,
};

export type SceneMetric = {
  sceneId: string;
  totalLines: number;
  pages: number;
  eighths: number;
  dialogueCount: number;
  characterCount: number;
  characterDialogues: Record<string, number>;
};

export type ScriptMetrics = {
  sceneMetrics: SceneMetric[];
  sceneMetricsById: Record<string, SceneMetric>;
  totals: {
    totalScenes: number;
    totalLines: number;
    totalPages: number;
    totalEighths: number;
    totalDialogues: number;
    totalCharacters: number;
  };
  /** 1-based scene index for footer when a scene is selected. */
  activeSceneNumber: number;
  /** 1-based page at start of active scene. */
  activePage: number;
};

const EMPTY_METRICS: ScriptMetrics = {
  sceneMetrics: [],
  sceneMetricsById: {},
  totals: {
    totalScenes: 0,
    totalLines: 0,
    totalPages: 0,
    totalEighths: 0,
    totalDialogues: 0,
    totalCharacters: 0,
  },
  activeSceneNumber: 1,
  activePage: 1,
};

function charWidth(text: string) {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += text.charCodeAt(i) <= 127 ? 1 : 2;
  }
  return w;
}

function blockLineCount(nodeName: string, text: string) {
  const width = LINE_WIDTH[nodeName] ?? 61;
  const padding = LINE_PADDING[nodeName] ?? 1;
  if (!text) return 1 + padding;
  const lines = text.split("\n");
  let total = 0;
  for (const line of lines) {
    total += Math.max(1, Math.ceil(charWidth(line) / width));
  }
  return total + padding;
}

function nodeName(node: unknown): string | null {
  if (!node || typeof node !== "object") return null;
  const r = node as Record<string, unknown>;
  const name = r.nodeName ?? r.type;
  return typeof name === "string" ? name : null;
}

function attrs(node: unknown): Record<string, unknown> {
  if (!node || typeof node !== "object") return {};
  const r = node as Record<string, unknown>;
  const raw = r.attributes ?? r.attrs;
  if (raw && typeof raw === "object") return raw as Record<string, unknown>;
  return r;
}

function textOf(node: unknown): string {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object") {
    const r = node as Record<string, unknown>;
    if (typeof r.text === "string") return r.text;
    if (r.children) return textOf(r.children);
  }
  return "";
}

function characterNameFromBlock(
  node: unknown,
  mentionIndex: Record<string, string>,
) {
  const a = attrs(node);
  const id = String(a.characterId ?? a.key ?? "");
  const label = String(a.value ?? a.name ?? a.characterName ?? "").trim();
  const plain = textOf(node).trim();
  return (label || plain || mentionIndex[id] || id).replace(/^@/, "").trim();
}

function characterLine(node: unknown, mentionIndex: Record<string, string>) {
  const a = attrs(node);
  const id = String(a.characterId ?? a.key ?? "");
  const name = characterNameFromBlock(node, mentionIndex);
  return id && name ? `【${name}(character)】` : name;
}

function collectMentions(root: unknown, index: Record<string, string>) {
  if (root == null || typeof root === "string") return;
  if (Array.isArray(root)) {
    root.forEach((n) => collectMentions(n, index));
    return;
  }
  if (typeof root !== "object") return;
  const r = root as Record<string, unknown>;
  if (nodeName(r) === "mention") {
    const a = attrs(r);
    const key = String(a.key ?? "");
    const value = String(a.value ?? a.name ?? "").trim();
    if (key && value) index[key] = value;
  }
  if (r.children) collectMentions(r.children, index);
}

function finalizeScene(metric: SceneMetric) {
  metric.characterCount = Object.keys(metric.characterDialogues).length;
  if (metric.totalLines === 0) {
    metric.pages = 0;
    metric.eighths = 0;
    return;
  }
  metric.pages = Math.max(1 / 8, metric.totalLines / 55);
  metric.eighths = Math.max(1, Math.round(8 * metric.pages));
}

function createSceneMetric(sceneId: string): SceneMetric {
  return {
    sceneId,
    characterDialogues: {},
    dialogueCount: 0,
    characterCount: 0,
    totalLines: 0,
    pages: 0,
    eighths: 0,
  };
}

export type ScriptMetricsOptions = {
  /** Normalized character name → entity id when script blocks lack characterId. */
  characterIdsByName?: Record<string, string>;
};

/** Compute metrics from Plate root JSON (production-compatible). */
export function computeScriptMetrics(
  plateRoot: unknown,
  activeSceneId?: string | null,
  options?: ScriptMetricsOptions,
): ScriptMetrics {
  if (!plateRoot || typeof plateRoot !== "object") return EMPTY_METRICS;
  const root = plateRoot as Record<string, unknown>;
  const children = root.children;
  if (!Array.isArray(children) || children.length === 0) return EMPTY_METRICS;

  const mentions: Record<string, string> = {};
  collectMentions(plateRoot, mentions);

  const sceneMetrics: SceneMetric[] = [];
  let current: SceneMetric | null = null;
  let lastCharacterId: string | null = null;

  for (const child of children) {
    const name = nodeName(child);
    if (!name) continue;
    const blockName = (BLOCK_NODE_NAMES[name as BlockNodeName] ?? name) as string;
    const lines = blockLineCount(
      blockName,
      blockName === "character"
        ? characterLine(child, mentions)
        : textOf(child).trim(),
    );

    if (blockName === "scene_heading") {
      if (current) {
        finalizeScene(current);
        sceneMetrics.push(current);
      }
      const id =
        typeof attrs(child).sceneId === "string"
          ? (attrs(child).sceneId as string)
          : `orphan_${sceneMetrics.length}`;
      current = createSceneMetric(id);
      lastCharacterId = null;
      current.totalLines += lines;
      continue;
    }

    if (!current) continue;
    current.totalLines += lines;

    if (blockName === "character") {
      const cid = attrs(child).characterId;
      let resolvedId: string | null = null;
      if (typeof cid === "string" && cid) {
        resolvedId = cid;
      } else {
        const name = characterNameFromBlock(child, mentions).toLowerCase();
        resolvedId = options?.characterIdsByName?.[name] ?? null;
      }
      if (resolvedId) {
        lastCharacterId = resolvedId;
        if (current.characterDialogues[resolvedId] === undefined) {
          current.characterDialogues[resolvedId] = 0;
        }
      }
    } else if (blockName === "dialogue" && lastCharacterId) {
      current.characterDialogues[lastCharacterId] =
        (current.characterDialogues[lastCharacterId] ?? 0) + 1;
      current.dialogueCount += 1;
    }
  }

  if (current) {
    finalizeScene(current);
    sceneMetrics.push(current);
  }

  if (sceneMetrics.length === 0) return EMPTY_METRICS;

  const sceneMetricsById: Record<string, SceneMetric> = {};
  let totalLines = 0;
  let totalPages = 0;
  let totalEighths = 0;
  let totalDialogues = 0;
  const characterIds = new Set<string>();
  let pageCursor = 1;
  let activeSceneNumber = 1;
  let activePage = 1;

  sceneMetrics.forEach((metric, index) => {
    sceneMetricsById[metric.sceneId] = metric;
    totalLines += metric.totalLines;
    totalPages += metric.pages;
    totalEighths += metric.eighths;
    totalDialogues += metric.dialogueCount;
    Object.keys(metric.characterDialogues).forEach((id) => characterIds.add(id));

    if (activeSceneId && metric.sceneId === activeSceneId) {
      activeSceneNumber = index + 1;
      activePage = Math.max(1, Math.ceil(pageCursor));
    }
    pageCursor += metric.pages;
  });

  if (!activeSceneId) {
    activeSceneNumber = 1;
    activePage = 1;
  }

  return {
    sceneMetrics,
    sceneMetricsById,
    totals: {
      totalScenes: sceneMetrics.length,
      totalLines,
      totalPages: Math.max(1, Math.ceil(totalPages) || 1),
      totalEighths,
      totalDialogues,
      totalCharacters: characterIds.size,
    },
    activeSceneNumber,
    activePage: Math.max(1, activePage),
  };
}

/** Metrics from Slate value via plate root shape. */
export function computeScriptMetricsFromPlateNodes(
  plateRoot: unknown,
  activeSceneId?: string | null,
  options?: ScriptMetricsOptions,
) {
  return computeScriptMetrics(plateRoot, activeSceneId, options);
}

/** Fallback: derive a single pseudo-scene from plain extracted text. */
export function computeScriptMetricsFromText(text: string): ScriptMetrics {
  const trimmed = text.trim();
  if (!trimmed) return EMPTY_METRICS;
  const lines = blockLineCount("action", trimmed);
  const metric = createSceneMetric("scene_fallback");
  metric.totalLines = lines;
  finalizeScene(metric);
  return computeScriptMetrics(
    {
      type: "root",
      children: [
        {
          type: "scene_heading",
          attributes: { sceneId: metric.sceneId },
          children: [{ text: "SCENE" }],
        },
        { type: "action", children: [{ text: trimmed }] },
      ],
    },
    metric.sceneId,
  );
}
