import { createHash, randomUUID } from "node:crypto";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** AI SDK UIMessage ids are short strings; Postgres `uuid` columns need a uuid. */
export function storedMessageId(clientId: string | undefined): string {
  const trimmed = clientId?.trim();
  if (trimmed && UUID_RE.test(trimmed)) return trimmed;
  if (!trimmed) return randomUUID();

  const hash = createHash("sha256")
    .update(`laper-chat/ui-msg:${trimmed}`)
    .digest();
  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
