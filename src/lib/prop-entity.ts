import type { LoroProp } from "@/lib/laper-loro";
import {
  CHARACTER_COLOR_PALETTE,
  normalizeCharacterColor,
} from "@/lib/character-entity";

/** Production prop card header gray (`#566E62` in shared palette). */
export const DEFAULT_PROP_COLOR = "#566E62";

export function normalizePropColor(color: string | undefined) {
  return /^#[0-9a-f]{6}$/i.test(color ?? "") ? color! : DEFAULT_PROP_COLOR;
}

export function pickNextPropColor(props: LoroProp[]) {
  const used = new Set(
    props.map((prop) => normalizePropColor(prop.color)),
  );
  const unused = CHARACTER_COLOR_PALETTE.find((hex) => !used.has(hex));
  if (unused) return unused;
  const last = props[props.length - 1];
  const palette = CHARACTER_COLOR_PALETTE as readonly string[];
  const lastIndex = palette.indexOf(normalizeCharacterColor(last?.color));
  return palette[(lastIndex + 1) % palette.length] ?? DEFAULT_PROP_COLOR;
}

export function findDuplicatePropName(
  props: LoroProp[],
  name: string,
  excludeId?: string,
) {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  return (
    props.find(
      (prop) =>
        prop.id !== excludeId &&
        prop.name.trim().toLowerCase() === normalized,
    ) ?? null
  );
}

export function formatPropMessage(template: string, name: string) {
  return template.replace("{{name}}", name.trim());
}

export function formatPropDuplicateMessage(
  template: string,
  name: string,
) {
  return formatPropMessage(template, name);
}
