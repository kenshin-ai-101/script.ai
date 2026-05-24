import {
  computeScriptMetricsFromPlateNodes,
  type LoroCharacter,
} from "@/lib/laper-loro";

export type CharacterAppearance = {
  characterId: string;
  sceneCount: number;
  dialogueCount: number;
};

function buildCharacterNameIndex(characters: LoroCharacter[]) {
  const characterIdsByName: Record<string, string> = {};
  for (const character of characters) {
    const name = character.name?.trim().toLowerCase();
    if (name) characterIdsByName[name] = character.id;
  }
  return characterIdsByName;
}

export function computeCharacterAppearances(
  plateRoot: unknown,
  characters: LoroCharacter[] = [],
): Record<string, CharacterAppearance> {
  const metrics = computeScriptMetricsFromPlateNodes(plateRoot, null, {
    characterIdsByName: buildCharacterNameIndex(characters),
  });
  const appearances: Record<string, CharacterAppearance> = {};

  for (const metric of metrics.sceneMetrics) {
    for (const [characterId, dialogueCount] of Object.entries(
      metric.characterDialogues,
    )) {
      const current = appearances[characterId] ?? {
        characterId,
        sceneCount: 0,
        dialogueCount: 0,
      };
      current.sceneCount += 1;
      current.dialogueCount += dialogueCount;
      appearances[characterId] = current;
    }
  }

  return appearances;
}
