export const CHARACTER_PORTRAIT_PROMPT_TEMPLATE = `Create an original cinematic character portrait for a fictional screenplay project.
Do not imitate a real actor, celebrity, public figure, or copyrighted character.
Style: realistic film casting portrait, natural skin texture, expressive eyes, subtle cinematic lighting, shallow depth of field, neutral background, high production value.
Project: {{projectTitle|Untitled screenplay}}.
Character name: {{name|unnamed character}}.
{{#gender}}Gender: {{gender}}.
{{/gender}}{{#age}}Age: {{age}}.
{{/age}}{{#occupation}}Occupation: {{occupation}}.
{{/occupation}}{{#bio}}Character bio: {{bio}}.
{{/bio}}{{#imageNote}}Appearance direction: {{imageNote}}.
{{/imageNote}}Frame as a square head-and-shoulders portrait suitable for a character card.`;

export const CHARACTER_PORTRAIT_PROMPT_META = {
  id: "character-portrait",
  source: "local-production-parity",
  syncedFrom: null,
  syncedAt: null,
} as const;
