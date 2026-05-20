/** Production Laper API uses `project_id`; local stubs historically used `id`. */
export function resolveProjectId(
  body: Record<string, unknown>,
): string | null {
  const raw = body.project_id ?? body.id;
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return null;
}

export function resolveTrashItems(
  body: Record<string, unknown>,
): { target_id: string; type: string }[] {
  if (Array.isArray(body.items)) {
    return body.items
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const row = item as Record<string, unknown>;
        const target_id =
          typeof row.target_id === "string"
            ? row.target_id
            : typeof row.id === "string"
              ? row.id
              : null;
        if (!target_id?.trim()) return null;
        const type =
          typeof row.type === "string" && row.type.trim()
            ? row.type.trim()
            : "project";
        return { target_id: target_id.trim(), type };
      })
      .filter((x): x is { target_id: string; type: string } => x != null);
  }
  const single = resolveProjectId(body);
  if (single) return [{ target_id: single, type: "project" }];
  return [];
}
