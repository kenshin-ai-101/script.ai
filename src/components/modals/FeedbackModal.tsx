"use client";

import { X } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";

type FeedbackModalProps = {
  onClose: () => void;
};

export function FeedbackModal({ onClose }: FeedbackModalProps) {
  const { dict } = useDictionary();
  const um = dict.app.userMenu;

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
        className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border border-border bg-background shadow-xl"
      >
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold">{um.feedbackTitle}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {um.feedbackDescription}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="space-y-3 px-5 py-4 text-sm text-muted-foreground">
          <p>{um.feedbackHint}</p>
          <a
            href="mailto:support@laper.ai"
            className="inline-flex rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground"
          >
            {um.feedbackAction}
          </a>
        </div>
      </div>
    </div>
  );
}
