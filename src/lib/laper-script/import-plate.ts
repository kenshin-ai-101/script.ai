import { fdxToPlateRoot } from "./fdx-parser";
import { fountainToPlateRoot } from "./fountain-parser";
import { plainTextToPlateRoot } from "./plate-text";

export type ImportPreview = {
  title: string;
  blockCount: number;
  plateRoot: ReturnType<typeof plainTextToPlateRoot>;
  format: "fdx" | "fountain" | "text";
};

export function fileToPlateRoot(fileName: string, raw: string) {
  if (/\.fdx$/i.test(fileName)) {
    return { plate: fdxToPlateRoot(raw), format: "fdx" as const };
  }
  if (/\.fountain$/i.test(fileName) || /^Title:/m.test(raw)) {
    return { plate: fountainToPlateRoot(raw), format: "fountain" as const };
  }
  return { plate: plainTextToPlateRoot(raw), format: "text" as const };
}

export function buildImportPreview(
  fileName: string,
  raw: string,
  title: string,
): ImportPreview {
  const { plate, format } = fileToPlateRoot(fileName, raw);
  const children = (plate as { children?: unknown[] }).children ?? [];
  return {
    title,
    blockCount: children.length,
    plateRoot: plate,
    format,
  };
}
