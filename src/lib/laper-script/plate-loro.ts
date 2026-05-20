import type { LoroDoc } from "loro-crdt";

const PLATE_KEY = "plateScript";

export function readPlateJsonFromDoc(doc: LoroDoc): unknown {
  const map = doc.getMap("script");
  const raw = map.get(PLATE_KEY);
  if (raw == null) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
  return raw;
}

export function writePlateRootToDoc(doc: LoroDoc, plate: unknown) {
  const map = doc.getMap("script");
  map.set(PLATE_KEY, JSON.stringify(plate));
}
