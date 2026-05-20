"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import { LaperApiError } from "@/lib/laper-api";
import { createAppProject } from "@/lib/projects";
import { openSubscriptionLimitModal } from "@/lib/modals/create-project-flow";

type NewProjectModalProps = {
  onSuccess: (projectId: string) => void;
  onClose: () => void;
};

export function NewProjectModal({ onSuccess, onClose }: NewProjectModalProps) {
  const { dict } = useDictionary();
  const m = dict.app.modals.newProject;
  const close = dict.app.modals.close;
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = useCallback(async () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setError(m.projectNameError);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const project = await createAppProject({ title: trimmed });
      onClose();
      onSuccess(project.id);
    } catch (err) {
      if (err instanceof LaperApiError && err.isProjectLimitReached) {
        onClose();
        openSubscriptionLimitModal("project_limit");
        return;
      }
      setError(err instanceof Error ? err.message : m.projectNameError);
    } finally {
      setBusy(false);
    }
  }, [title, m.projectNameError, onClose, onSuccess]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={close}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal
        aria-labelledby="new-project-title"
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-background shadow-xl"
      >
        <div className="relative aspect-[2.35/1] w-full">
          <Image
            src="/images/new-script-hero.png"
            alt=""
            fill
            className="object-cover"
            sizes="(max-width: 32rem) 100vw, 32rem"
            priority
          />
        </div>

        <div className="relative px-6 pb-6 pt-5">
          <button
            type="button"
            className="absolute right-4 top-4 rounded-full p-1 text-muted-foreground hover:bg-accent"
            aria-label={close}
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>

          <h2
            id="new-project-title"
            className="pr-8 text-xl font-semibold tracking-tight text-foreground"
          >
            {m.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {m.description}
          </p>

          <label className="mt-6 block text-sm font-semibold text-foreground">
            {m.nameLabel}
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") void submit();
              }}
              placeholder={m.namePlaceholder}
              autoFocus
              className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-base outline-none ring-primary/30 transition-shadow placeholder:text-muted-foreground/60 focus:border-primary/40 focus:ring-2"
            />
          </label>
          {error ? (
            <p className="mt-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="mt-6 flex justify-end">
            <Button
              variant="primary"
              size="medium"
              className="rounded-full px-6"
              disabled={busy}
              onClick={() => void submit()}
            >
              {m.createProject}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
