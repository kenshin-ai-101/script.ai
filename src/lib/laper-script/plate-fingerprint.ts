import type { Descendant } from "slate";

import { slateValueToPlateRoot } from "./plate-serializer";

/** Stable fingerprint for remote vs local plate updates. */
export function slatePlateFingerprint(nodes: Descendant[]): string {
  return JSON.stringify(slateValueToPlateRoot(nodes));
}
