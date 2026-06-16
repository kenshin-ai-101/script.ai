import type { SupabaseClient, User } from "@supabase/supabase-js";

import { LEDGER_REASON, SIGNUP_CREDITS } from "./credits-config";

export type DbProject = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  visibility: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  last_opened_at: string | null;
};

export function toLaperProject(row: DbProject) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    visibility: row.visibility,
    created_at: row.created_at,
    updated_at: row.updated_at,
    deleted_at: row.deleted_at,
    last_opened_at: row.last_opened_at,
  };
}

export function paginate<T>(
  items: T[],
  page: number,
  pageSize: number,
) {
  const p = Math.max(1, page);
  const size = Math.min(100, Math.max(1, pageSize));
  const start = (p - 1) * size;
  return {
    items: items.slice(start, start + size),
    total: items.length,
    page: p,
    page_size: size,
  };
}

export async function ensureUserProfile(client: SupabaseClient, user: User) {
  const { data: existing } = await client
    .from("laper_user_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) return;

  const code = user.id.replace(/-/g, "").slice(0, 8).toUpperCase();
  await client.from("laper_user_profiles").insert({
    user_id: user.id,
    credit_balance: SIGNUP_CREDITS,
    referral_code: code,
  });

  await client.from("laper_credit_ledger").insert({
    user_id: user.id,
    amount: SIGNUP_CREDITS,
    reason: LEDGER_REASON.welcomeBonus,
  });
}

export function referralUrl(code: string) {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/register?ref=${code}`;
}
