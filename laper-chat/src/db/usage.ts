import { isSupabaseChatStoreConfigured } from "./supabase-admin.js";
import * as fileUsage from "./usage-file.js";
import * as supabaseUsage from "./usage-supabase.js";

export async function getUsageForUser(userId: string): Promise<number> {
  return isSupabaseChatStoreConfigured()
    ? supabaseUsage.getUsageForUser(userId)
    : fileUsage.getUsageForUser(userId);
}

export async function incrementUsage(userId: string): Promise<number> {
  return isSupabaseChatStoreConfigured()
    ? supabaseUsage.incrementUsage(userId)
    : fileUsage.incrementUsage(userId);
}
