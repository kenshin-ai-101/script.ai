import type { Context, Next } from "hono";

import { bearerToken, verifySupabaseJwt } from "../auth/supabase-jwt.js";
import { err } from "./envelope.js";

export type V1Variables = {
  userId: string;
  userEmail: string | null;
};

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

  if (!result.ok) {
    const { body, status } = err("unauthorized", `Invalid token (${result.reason})`, 401);
    return c.json(body, status);
  }

  c.set("userId", result.user.id);
  c.set("userEmail", result.user.email);
  await next();
}
