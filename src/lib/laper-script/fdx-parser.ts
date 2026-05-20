import type { ScreenplayBlockType } from "./screenplay-blocks";

type PlateChild = {
  type: string;
  children: { text: string }[];
};

const FDX_TYPE_MAP: Record<string, ScreenplayBlockType> = {
  "Scene Heading": "scene_heading",
  Action: "action",
  Character: "character",
  Parenthetical: "parenthetical",
  Dialogue: "dialogue",
  Transition: "transition",
  Shot: "shot",
  General: "general",
};

function decodeXml(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function extractParagraphs(xml: string) {
  const blocks: { type: ScreenplayBlockType; text: string }[] = [];
  const re =
    /<Paragraph[^>]*Type="([^"]*)"[^>]*>([\s\S]*?)<\/Paragraph>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml))) {
    const fdxType = match[1] ?? "Action";
    const inner = match[2] ?? "";
    const text = decodeXml(inner.replace(/<[^>]+>/g, "")).trim();
    if (!text) continue;
    const type = FDX_TYPE_MAP[fdxType] ?? "action";
    blocks.push({ type, text });
  }
  return blocks;
}

/** Structured FDX → Plate root (production-compatible block types). */
export function fdxToPlateRoot(xml: string) {
  const paragraphs = extractParagraphs(xml);
  if (paragraphs.length === 0) {
    return {
      type: "root",
      children: [{ type: "action", children: [{ text: "" }] }],
    };
  }

  const children: PlateChild[] = paragraphs.map(({ type, text }) => ({
    type,
    children: [{ text }],
  }));

  return { type: "root", children };
}
