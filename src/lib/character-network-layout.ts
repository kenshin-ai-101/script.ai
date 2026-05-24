import type { LoroCharacter } from "@/lib/laper-loro";

export const NETWORK_CARD_WIDTH = 256;
export const NETWORK_CARD_SCALE = 0.55;

const SCALED_WIDTH = NETWORK_CARD_WIDTH * NETWORK_CARD_SCALE;
const SCALED_HEIGHT = 320 * NETWORK_CARD_SCALE;

export type NetworkCharacterLayout = {
  id: string;
  left: number;
  top: number;
  centerX: number;
  centerY: number;
};

function hasStoredPosition(character: LoroCharacter) {
  return (character.x ?? 0) !== 0 || (character.y ?? 0) !== 0;
}

function toLayout(id: string, left: number, top: number): NetworkCharacterLayout {
  return {
    id,
    left,
    top,
    centerX: left + SCALED_WIDTH / 2,
    centerY: top + SCALED_HEIGHT * 0.42,
  };
}

function demoTriangleAnchors(width: number, height: number) {
  return [
    { left: 48, top: height - 48 - SCALED_HEIGHT },
    { left: width - 48 - SCALED_WIDTH, top: height - 48 - SCALED_HEIGHT },
    { left: width / 2 - SCALED_WIDTH / 2, top: 48 },
  ];
}

function autoAnchors(
  count: number,
  width: number,
  height: number,
): Array<{ left: number; top: number }> {
  if (count <= 3) {
    const anchors = demoTriangleAnchors(width, height);
    return Array.from({ length: count }, (_, index) => anchors[index]);
  }

  const radius = Math.min(width, height) * 0.32;
  const cx = width / 2;
  const cy = height / 2;

  return Array.from({ length: count }, (_, index) => {
    const angle = (2 * Math.PI * index) / count - Math.PI / 2;
    return {
      left: cx + radius * Math.cos(angle) - SCALED_WIDTH / 2,
      top: cy + radius * Math.sin(angle) - SCALED_HEIGHT / 2,
    };
  });
}

export function layoutNetworkCharacters(
  characters: LoroCharacter[],
  width: number,
  height: number,
): NetworkCharacterLayout[] {
  if (width <= 0 || height <= 0) return [];

  const anchors = autoAnchors(characters.length, width, height);
  let autoIndex = 0;

  return characters.map((character) => {
    if (hasStoredPosition(character)) {
      return toLayout(character.id, character.x ?? 0, character.y ?? 0);
    }

    const anchor = anchors[autoIndex] ?? anchors[anchors.length - 1];
    autoIndex += 1;
    return toLayout(character.id, anchor.left, anchor.top);
  });
}
