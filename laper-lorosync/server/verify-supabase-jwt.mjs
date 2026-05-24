/**
 * Local Supabase JWT checks for the dev lorosync server.
 * Avoids `auth.getUser()` on every WebSocket (often ETIMEDOUT in CN / offline dev).
 * Supports legacy HS256 (JWT secret) and Supabase JWT Signing Keys (ES256/RS256 JWKS).
 */

import crypto from "node:crypto";

function base64UrlDecode(segment) {
  const pad = "=".repeat((4 - (segment.length % 4)) % 4);
  const b64 = segment.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Buffer.from(b64, "base64");
}

/**
 * @param {string} token
 * @returns {Record<string, unknown> | null}
 */
export function decodeJwtPayload(token) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(base64UrlDecode(parts[1]).toString("utf8"));
  } catch {
    return null;
  }
}

function decodeJwtHeader(token) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(base64UrlDecode(parts[0]).toString("utf8"));
  } catch {
    return null;
  }
}

/**
 * @param {string} token
 * @param {string} secret
 */
function verifyHs256Signature(token, secret) {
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

/** @type {Map<string, { keys: Record<string, unknown>[], fetchedAt: number }>} */
const jwksCache = new Map();
const JWKS_TTL_MS = 10 * 60 * 1000;

async function fetchJwks(supabaseUrl) {
  const base = supabaseUrl.replace(/\/$/, "");
  const cached = jwksCache.get(base);
  if (cached && Date.now() - cached.fetchedAt < JWKS_TTL_MS) {
    return cached.keys;
  }
  const res = await fetch(`${base}/auth/v1/.well-known/jwks.json`);
  if (!res.ok) throw new Error(`JWKS fetch failed (${res.status})`);
  const body = await res.json();
  const keys = Array.isArray(body.keys) ? body.keys : [];
  jwksCache.set(base, { keys, fetchedAt: Date.now() });
  return keys;
}

function verifyAsymmetricSignature(token, jwk, alg) {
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

async function verifyWithJwks(token, supabaseUrl, header) {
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

/**
 * @param {string} token
 * @param {{ supabaseUrl?: string, jwtSecret?: string }} options
 * @returns {Promise<{ ok: true, user: { id: string, email: string | null } } | { ok: false, reason: string }>}
 */
export async function verifySupabaseJwtLocal(token, options = {}) {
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
    } catch {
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
