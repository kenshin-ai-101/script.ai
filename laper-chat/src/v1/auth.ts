import type { Context, Next } from "hono";

import { verifySupabaseJwtRemote } from "../auth/supabase-remote-auth.js";
import { bearerToken, verifySupabaseJwt } from "../auth/supabase-jwt.js";
import { err } from "./envelope.js";

export type V1Variables = {
  userId: string;
  userEmail: string | null;
};

const REMOTE_AUTH_FALLBACK_REASONS = new Set([
  "jwks_unavailable",
  "bad_signature",
  "iss_mismatch",
]);

export async function v1AuthMiddleware(c: Context, next: Next) {
  const token = bearerToken(c.req.header("Authorization"));
  if (!token) {
    const { body, status } = err("unauthorized", "Missing Bearer token", 401);
    return c.json(body, status);
  }

  const result = await verifySupabaseJwt(token, {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    jwtSecret:
      process.env.SUPABASE_JWT_SECRET?.trim() ||
      process.env.JWT_SECRET?.trim() ||
      undefined,
  });

  if (result.ok) {
    c.set("userId", result.user.id);
    c.set("userEmail", result.user.email);
    await next();
    return;
  }

  if (REMOTE_AUTH_FALLBACK_REASONS.has(result.reason)) {
    const remote = await verifySupabaseJwtRemote(token);
    if (remote) {
      c.set("userId", remote.id);
      c.set("userEmail", remote.email);
      await next();
      return;
    }
  }

  const { body, status } = err(
    "unauthorized",
    `Invalid token (${result.reason})`,
    401,
  );
  return c.json(body, status);
}
