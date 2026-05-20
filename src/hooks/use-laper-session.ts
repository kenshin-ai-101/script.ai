"use client";

import { useEffect } from "react";

import { bindLaperApiSession, isRemoteProjectsEnabled } from "@/lib/projects";

/** Mirrors production session bootstrap (API bind on app mount). */
export function useLaperSession() {
  useEffect(() => {
    if (!isRemoteProjectsEnabled()) return;
    void bindLaperApiSession().catch(() => {
      /* non-fatal for local-only mode */
    });
  }, []);
}
