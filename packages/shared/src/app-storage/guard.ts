"use client";

import { getAlignedModeConfigError, getAppStorageProfile } from "./config";

let warned = false;

/** One-time dev warning when env mixes local Supabase with production backends. */
export function warnStorageMisconfiguration(): void {
  if (typeof window === "undefined" || process.env.NODE_ENV === "production") {
    return;
  }
  if (warned) return;

  const alignedError = getAlignedModeConfigError();
  if (alignedError) {
    warned = true;
    console.warn(`[laper] ${alignedError}`);
    return;
  }

  const profile = getAppStorageProfile();
  if (profile.mode === "aligned" && profile.scripts === "loro-idb") {
    warned = true;
    console.warn(
      "[laper] aligned mode without NEXT_PUBLIC_LORO_SYNC_URL: script bodies stay in this browser's IndexedDB only (same as isolated). " +
        "Set your test/staging lorosync URL (e.g. wss://lorosync.staging.example.com) to match production cross-device sync.",
    );
    return;
  }
  if (
    profile.supabaseConfigured &&
    (profile.usesProductionApi || profile.usesProductionLoro)
  ) {
    warned = true;
    console.warn(
      "[laper] Local Supabase is configured but API/lorosync URLs point at production. " +
        "The API will reject tokens from a non-production Supabase project. " +
        "Use staging URLs or set NEXT_PUBLIC_ALLOW_PRODUCTION_BACKEND=true.",
    );
  }
}
