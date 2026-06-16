"use client";

/** Production-style dialog launcher (`Dl.open`). */

import type { AfterCreateProjectOptions } from "@/lib/navigate-after-create-project";

export type ModalId =
  | "fdx-import"
  | "settings"
  | "referrals"
  | "credits"
  | "new-project"
  | "subscription"
  | "community"
  | "feedback";

/** Production settings sidebar tabs (`#settings/{tab}`). */
export type SettingsPanelTab =
  | "profile"
  | "account"
  | "subscription"
  | "billing"
  | "gift";

/** @deprecated Use SettingsPanelTab for settings modal; referrals/credits are separate modals. */
export type SettingsTab = SettingsPanelTab;

export type ModalPayload = {
  "fdx-import": Record<string, never>;
  settings: { tab?: SettingsPanelTab };
  referrals: Record<string, never>;
  credits: Record<string, never>;
  "new-project": {
    onSuccess: (projectId: string, options?: AfterCreateProjectOptions) => void;
    quotaPrechecked?: boolean;
  };
  subscription: { reason?: "project_limit" | "invite_limit" | "upgrade" };
  community: Record<string, never>;
  feedback: Record<string, never>;
};

export type ModalState = {
  [K in ModalId]: { id: K; props: ModalPayload[K] };
}[ModalId];

type Listener = () => void;

let current: ModalState | null = null;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((fn) => fn());
}

export const Dl = {
  open<K extends ModalId>(id: K, props: ModalPayload[K]) {
    current = { id, props } as ModalState;
    emit();
  },

  close() {
    if (!current) return;
    current = null;
    emit();
    if (typeof window !== "undefined" && window.location.hash) {
      const path = window.location.pathname + window.location.search;
      window.history.replaceState(null, "", path);
    }
  },

  getState(): ModalState | null {
    return current;
  },

  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
