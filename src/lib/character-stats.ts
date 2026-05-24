import { computeScriptMetricsFromPlateNodes } from "@/lib/laper-loro";

export type CharacterAppearance = {
  characterId: string;
  sceneCount: number;
  dialogueCount: number;
};

export function computeCharacterAppearances(
  plateRoot: unknown,
): Record<string, CharacterAppearance> {
  const metrics = computeScriptMetricsFromPlateNodes(plateRoot, null);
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
