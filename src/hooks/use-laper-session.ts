"use client";

import { useEffect } from "react";

import { bindLaperApiSession, isRemoteProjectsEnabled } from "@/lib/projects";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

/** Keeps `laperApi` aligned with Supabase auth when using remote project storage. */
export function useLaperSession() {
  useEffect(() => {
    if (!isRemoteProjectsEnabled() || !isSupabaseConfigured()) return;

    const supabase = createClient();
    void bindLaperApiSession().catch(() => {
      /* non-fatal */
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void bindLaperApiSession().catch(() => {
        /* non-fatal */
      });
    });

    return () => subscription.unsubscribe();
  }, []);
}
