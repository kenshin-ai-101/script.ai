export function parseImportedFilename(name: string): string {
  return name.replace(/\.(fdx|fountain|txt|md)$/i, "").trim() || "Imported screenplay";
}

/** Best-effort FDX → plain text (production parses FDX client-side). */
export function fdxToPlainText(xml: string): string {
  const withoutTags = xml
    .replace(/<Paragraph[^>]*Type="Scene Heading"[^>]*>/gi, "\n\n")
    .replace(/<Paragraph[^>]*>/gi, "\n")
    .replace(/<\/Paragraph>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
  return withoutTags
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n\n");
}

export async function fileToPlainText(file: File): Promise<string> {
  const raw = await file.text();
  if (/\.fdx$/i.test(file.name)) return fdxToPlainText(raw);
  return raw;
}
