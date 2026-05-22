/**
 * Local Supabase JWT checks for the dev lorosync server.
 * Avoids `auth.getUser()` on every WebSocket (often ETIMEDOUT in CN / offline dev).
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

/**
 * @param {string} token
 * @param {{ supabaseUrl?: string, jwtSecret?: string }} options
 * @returns {{ ok: true, user: { id: string, email: string | null } } | { ok: false, reason: string }}
 */
export function verifySupabaseJwtLocal(token, options = {}) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.sub !== "string" || !payload.sub) {
    return { ok: false, reason: "invalid_token" };
  }

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === "number" && payload.exp < now - 30) {
    return { ok: false, reason: "expired" };
  }

  const { supabaseUrl, jwtSecret } = options;
  if (jwtSecret) {
    if (!verifyHs256Signature(token, jwtSecret)) {
      return { ok: false, reason: "bad_signature" };
    }
  }

  if (supabaseUrl && typeof payload.iss === "string") {
    const expectedIss = `${supabaseUrl.replace(/\/$/, "")}/auth/v1`;
    if (payload.iss !== expectedIss) {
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
