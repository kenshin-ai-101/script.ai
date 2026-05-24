import crypto from "node:crypto";

export type AuthUser = { id: string; email: string | null };

function base64UrlDecode(segment: string): Buffer {
  const pad = "=".repeat((4 - (segment.length % 4)) % 4);
  const b64 = segment.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Buffer.from(b64, "base64");
}

function decodeJwtPart(token: string, index: number): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(base64UrlDecode(parts[index]!).toString("utf8")) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  return decodeJwtPart(token, 1);
}

function decodeJwtHeader(token: string): Record<string, unknown> | null {
  return decodeJwtPart(token, 0);
}

function verifyHs256Signature(token: string, secret: string): boolean {
  const [header, payload, signature] = token.split(".");
  if (!header || !payload || !signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${header}.${payload}`)
    .digest();
  const actual = base64UrlDecode(signature);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

type JwkRecord = Record<string, unknown> & { kid?: string; alg?: string };

const jwksCache = new Map<string, { keys: JwkRecord[]; fetchedAt: number }>();
const JWKS_TTL_MS = 10 * 60 * 1000;

async function fetchJwks(supabaseUrl: string): Promise<JwkRecord[]> {
  const base = supabaseUrl.replace(/\/$/, "");
  const cached = jwksCache.get(base);
  if (cached && Date.now() - cached.fetchedAt < JWKS_TTL_MS) {
    return cached.keys;
  }

  const jwksUrl = `${base}/auth/v1/.well-known/jwks.json`;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(jwksUrl, {
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        throw new Error(`JWKS fetch failed (${res.status})`);
      }
      const body = (await res.json()) as { keys?: JwkRecord[] };
      const keys = Array.isArray(body.keys) ? body.keys : [];
      jwksCache.set(base, { keys, fetchedAt: Date.now() });
      return keys;
    } catch (error) {
      lastError = error;
    }
  }
  const detail =
    lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`JWKS fetch failed for ${jwksUrl}: ${detail}`);
}

function verifyAsymmetricSignature(
  token: string,
  jwk: JwkRecord,
  alg: string,
): boolean {
  const [header, payload, signature] = token.split(".");
  if (!header || !payload || !signature) return false;

  const data = Buffer.from(`${header}.${payload}`, "utf8");
  const sig = base64UrlDecode(signature);

  try {
    const key = crypto.createPublicKey({ key: jwk, format: "jwk" });
    if (alg === "ES256") {
      return crypto.verify("sha256", data, { key, dsaEncoding: "ieee-p1363" }, sig);
    }
    if (alg === "RS256") {
      return crypto.verify("sha256", data, key, sig);
    }
    return false;
  } catch {
    return false;
  }
}

async function verifyWithJwks(
  token: string,
  supabaseUrl: string,
  header: Record<string, unknown>,
): Promise<boolean> {
  const alg = typeof header.alg === "string" ? header.alg : "";
  if (alg !== "ES256" && alg !== "RS256") return false;

  const keys = await fetchJwks(supabaseUrl);
  const kid = typeof header.kid === "string" ? header.kid : undefined;
  const candidates = kid ? keys.filter((k) => k.kid === kid) : keys;
  const pool = candidates.length > 0 ? candidates : keys;

  for (const jwk of pool) {
    if (jwk.alg && jwk.alg !== alg) continue;
    if (verifyAsymmetricSignature(token, jwk, alg)) return true;
  }
  return false;
}

/** Local Supabase JWT verification (HS256 legacy secret + ES256/RS256 JWKS). */
export async function verifySupabaseJwt(
  token: string,
  options: { supabaseUrl?: string; jwtSecret?: string } = {},
): Promise<{ ok: true; user: AuthUser } | { ok: false; reason: string }> {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.sub !== "string" || !payload.sub) {
    return { ok: false, reason: "invalid_token" };
  }

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === "number" && payload.exp < now - 30) {
    return { ok: false, reason: "expired" };
  }

  const { supabaseUrl, jwtSecret } = options;
  const header = decodeJwtHeader(token);
  const alg = typeof header?.alg === "string" ? header.alg : "";

  if (alg === "HS256" && jwtSecret) {
    if (!verifyHs256Signature(token, jwtSecret)) {
      return { ok: false, reason: "bad_signature" };
    }
  } else if ((alg === "ES256" || alg === "RS256") && supabaseUrl) {
    try {
      const ok = header ? await verifyWithJwks(token, supabaseUrl, header) : false;
      if (!ok) return { ok: false, reason: "bad_signature" };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.warn("[laper-chat] JWKS verification failed:", detail);
      return { ok: false, reason: "jwks_unavailable" };
    }
  } else if (jwtSecret && alg && alg !== "HS256") {
    return { ok: false, reason: "bad_signature" };
  }

  if (supabaseUrl && typeof payload.iss === "string") {
    const expectedIss = `${supabaseUrl.replace(/\/$/, "")}/auth/v1`;
    if (payload.iss !== expectedIss && payload.iss !== "supabase") {
      return { ok: false, reason: "iss_mismatch" };
    }
  }

  return {
    ok: true,
    user: {
      id: payload.sub,
      email: typeof payload.email === "string" ? payload.email : null,
    },
  };
}

export function bearerToken(authorization: string | undefined): string | null {
  if (!authorization?.startsWith("Bearer ")) return null;
  const token = authorization.slice(7).trim();
  return token || null;
}
