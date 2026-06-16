"use client";

import { X } from "lucide-react";

import { ReferralsPanel } from "@/components/app/ReferralsPanel";
import { useDictionary } from "@/i18n/dictionary-context";

type ReferralsModalProps = {
  onClose: () => void;
};

export function ReferralsModal({ onClose }: ReferralsModalProps) {
  const { dict } = useDictionary();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={dict.app.modals.close}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal
        className="relative z-10 flex max-h-[92vh] w-full max-w-[1120px] flex-col overflow-hidden rounded-xl border border-border bg-background shadow-xl"
        style={{ width: "min(1120px, 92vw)" }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={dict.app.modals.close}
        >
          <X className="h-5 w-5" />
        </button>
        <div className="overflow-hidden p-6">
          <ReferralsPanel />
        </div>
      </div>
    </div>
  );
}
