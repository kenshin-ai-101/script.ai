"use client";

import { X } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import { FOOTER_CONNECT_LINKS } from "@/lib/footer-links";

type CommunityContactModalProps = {
  onClose: () => void;
};

export function CommunityContactModal({ onClose }: CommunityContactModalProps) {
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
            <h2 className="text-lg font-semibold">{um.communityTitle}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {um.communityDescription}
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
        <div className="grid grid-cols-3 gap-4 p-6">
          {FOOTER_CONNECT_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex aspect-square flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-3 text-center transition-colors hover:bg-accent"
            >
              <span className="text-sm font-medium text-foreground">
                {link.label === "Twitter"
                  ? um.communityTwitter
                  : link.label === "Xiaohongshu"
                    ? um.communityXiaohongshu
                    : um.communityDiscord}
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
