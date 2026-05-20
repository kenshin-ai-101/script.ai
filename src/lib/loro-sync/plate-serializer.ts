import type { Descendant } from "slate";
import type { LoroDoc } from "loro-crdt";

import { readPlateJsonFromDoc, writePlateRootToDoc } from "@/lib/laper-script/plate-loro";
import {
  plateToSlateValue,
  slateValueToPlateRoot,
} from "@/lib/laper-script/plate-serializer";
import { plainTextToPlateRoot } from "@/lib/laper-script/plate-text";

/** Write Slate nodes into a Loro doc (script.plateScript map). */
export function nodesToLoro(doc: LoroDoc, nodes: Descendant[]) {
  writePlateRootToDoc(doc, slateValueToPlateRoot(nodes));
}

/** Read Slate nodes from a Loro doc. */
export function loroToNodes(doc: LoroDoc): Descendant[] {
  const plate = readPlateJsonFromDoc(doc);
  if (plate) return plateToSlateValue(plate);
  return plateToSlateValue(plainTextToPlateRoot(""));
}
