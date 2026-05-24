export function createLoroId(prefix: string) {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

const SCENE_ID_PREFIX = "SCENE_";
const SCENE_ID_BODY_LENGTH = 8;
const SCENE_ID_CHARSETS = [
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  "abcdefghijklmnopqrstuvwxyz",
  "0123456789",
] as const;
const SCENE_ID_CHARSET = SCENE_ID_CHARSETS.join("");

function randomIndex(length: number) {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const value = crypto.getRandomValues(new Uint32Array(1))[0];
    return value % length;
  }
  return Math.floor(Math.random() * length);
}

function shuffled(value: string[]) {
  const next = [...value];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1);
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

function takeRandomChar(pool: string[]) {
  const [char] = pool.splice(randomIndex(pool.length), 1);
  return char;
}

/** Scene ids exposed in scene URLs: SCENE_ + 8 unique mixed-case alphanumeric chars. */
export function createSceneId(existingIds: Iterable<string> = []) {
  const used = new Set(existingIds);

  for (;;) {
    const required = SCENE_ID_CHARSETS.map((charset) =>
      takeRandomChar([...charset]),
    );
    const remainingPool = [...SCENE_ID_CHARSET].filter(
      (char) => !required.includes(char),
    );
    const remainder = Array.from(
      { length: SCENE_ID_BODY_LENGTH - required.length },
      () => takeRandomChar(remainingPool),
    );
    const id = `${SCENE_ID_PREFIX}${shuffled([...required, ...remainder]).join("")}`;
    if (!used.has(id)) return id;
  }
}

export function isSceneId(value: string) {
  return /^SCENE_[A-Za-z0-9]{8}$/.test(value);
}
