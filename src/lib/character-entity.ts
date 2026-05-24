import type { LoroCharacter } from "@/lib/laper-loro";
import {
  ENTITY_THEME_COLOR_HEXES,
  ENTITY_THEME_COLORS,
} from "@/lib/entity-theme-colors";

export const DEFAULT_CHARACTER_COLOR = "#2d6b4f";

/** Production honeycomb palette (`ro` in laper.ai bundle). */
export const CHARACTER_COLOR_PALETTE = ENTITY_THEME_COLOR_HEXES;
export type CharacterColorPaletteHex =
  (typeof ENTITY_THEME_COLORS)[number]["hex"];

export function normalizeCharacterColor(color: string | undefined) {
  return /^#[0-9a-f]{6}$/i.test(color ?? "")
    ? color!
    : DEFAULT_CHARACTER_COLOR;
}

export function characterCardGradient(hex: string, angle = "180deg") {
  const color = normalizeCharacterColor(hex).slice(1);
  const r = parseInt(color.slice(0, 2), 16);
  const g = parseInt(color.slice(2, 4), 16);
  const b = parseInt(color.slice(4, 6), 16);
  const darker = `rgb(${Math.round(r * 0.8)}, ${Math.round(g * 0.8)}, ${Math.round(b * 0.8)})`;
  const lighter = `rgb(${Math.min(255, Math.round(r * 1.2))}, ${Math.min(255, Math.round(g * 1.2))}, ${Math.min(255, Math.round(b * 1.2))})`;
  return `linear-gradient(${angle}, ${lighter} 0%, ${darker} 100%)`;
}

export function pickNextCharacterColor(characters: LoroCharacter[]) {
  const used = new Set(
    characters.map((character) => normalizeCharacterColor(character.color)),
  );
  const unused = CHARACTER_COLOR_PALETTE.find((hex) => !used.has(hex));
  if (unused) return unused;
  const last = characters[characters.length - 1];
  const palette = CHARACTER_COLOR_PALETTE as readonly string[];
  const lastIndex = palette.indexOf(normalizeCharacterColor(last?.color));
  return palette[(lastIndex + 1) % palette.length] ?? DEFAULT_CHARACTER_COLOR;
}

export function findDuplicateCharacterName(
  characters: LoroCharacter[],
  name: string,
  excludeId?: string,
) {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  return (
    characters.find(
      (character) =>
        character.id !== excludeId &&
        character.name.trim().toLowerCase() === normalized,
    ) ?? null
  );
}

export function formatCharacterMessage(template: string, name: string) {
  return template.replace("{{name}}", name.trim());
}

export function formatCharacterCountMessage(
  template: string,
  values: Record<string, string | number>,
) {
  return Object.entries(values).reduce(
    (message, [key, value]) => message.replace(`{{${key}}}`, String(value)),
    template,
  );
}

export function genderLabel(
  gender: string | undefined,
  labels: Record<string, string>,
) {
  if (!gender || gender === "unset") return null;
  return labels[gender] ?? gender;
}

export function buildCharacterMeta(
  character: LoroCharacter,
  labels: {
    gender: Record<string, string>;
    ageYears: string;
  },
) {
  const gender = genderLabel(character.gender, labels.gender);
  const age = character.age?.trim()
    ? formatCharacterCountMessage(labels.ageYears, { age: character.age.trim() })
    : null;
  const occupation = character.occupation?.trim() || null;
  return [gender, age, occupation].filter(Boolean).join(" · ");
}

export function isCharacterProfileIncomplete(character: LoroCharacter) {
  const hasName = Boolean(character.name?.trim());
  const hasBio = Boolean(character.bio?.trim());
  const hasRole = Boolean(character.occupation?.trim());
  const hasAge = Boolean(character.age?.trim());
  const hasGender = Boolean(character.gender && character.gender !== "unset");
  return hasName && !(hasBio || hasRole || hasAge || hasGender);
}
