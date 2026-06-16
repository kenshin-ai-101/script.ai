export function ok<T>(data: T) {
  return { code: "ok" as const, data };
}

export function err(
  code: string,
  message: string,
  status: 400 | 401 | 402 | 403 | 404 | 429 | 500 = 400,
) {
  return { body: { code, message }, status };
}
