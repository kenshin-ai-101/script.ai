"use client";

import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { ReactNode } from "react";

type ProjectEntityModalProps = {
  title: string;
  description: string;
  closeLabel: string;
  widthClassName?: string;
  footer: ReactNode;
  onClose: () => void;
  children: ReactNode;
};

/** Entity edit drawer — right-side panel, scroll body, footer actions. */
export function ProjectEntityModal({
  title,
  description,
  closeLabel,
  widthClassName = "max-w-[600px]",
  footer,
  onClose,
  children,
}: ProjectEntityModalProps) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[2000] flex items-stretch justify-end bg-black/20 backdrop-blur-[1px]">
      <button
        type="button"
        className="min-w-0 flex-1"
        aria-label={closeLabel}
        onClick={onClose}
      />
      <EntityDrawerPanel
        title={title}
        description={description}
        closeLabel={closeLabel}
        widthClassName={widthClassName}
        footer={footer}
        onClose={onClose}
      >
        {children}
      </EntityDrawerPanel>
    </div>,
    document.body,
  );
}

function EntityDrawerPanel({
  title,
  description,
  closeLabel,
  widthClassName,
  footer,
  onClose,
  children,
}: {
  title: string;
  description: string;
  closeLabel: string;
  widthClassName: string;
  footer: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-entity-modal-title"
      className={[
        "flex h-full w-full flex-col overflow-hidden border-l border-border bg-[#fcfdfc] shadow-2xl",
        widthClassName,
      ].join(" ")}
      onClick={(event) => event.stopPropagation()}
    >
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-6 pb-4 pt-5">
        <DrawerHeaderText title={title} description={description} />
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={closeLabel}
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <EntityDrawerBody>{children}</EntityDrawerBody>

      <footer className="flex shrink-0 items-center gap-3 border-t border-border px-6 py-4">
        {footer}
      </footer>
    </aside>
  );
}

function DrawerHeaderText({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="min-w-0 pr-2">
      <h2
        id="project-entity-modal-title"
        className="text-[22px] font-semibold leading-tight text-[#111817]"
      >
        {title}
      </h2>
      <p className="mt-1 text-[13px] text-[#6b7370]">{description}</p>
    </div>
  );
}

function EntityDrawerBody({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3">{children}</div>
  );
}
