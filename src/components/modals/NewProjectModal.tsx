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
  onSuccess: (
    projectId: string,
    options?: { initialPrompt?: string },
  ) => void;
  onClose: () => void;
};

export function NewProjectModal({ onSuccess, onClose }: NewProjectModalProps) {
  const { dict } = useDictionary();
  const m = dict.app.modals.newProject;
  const close = dict.app.modals.close;
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = useCallback(async () => {
    const trimmedTitle = title.trim();
    const trimmedPrompt = prompt.trim();
    if (!trimmedTitle) {
      setError(m.projectNameError);
      return;
    }
    if (!trimmedPrompt) {
      setError(m.projectPromptError);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const project = await createAppProject({ title: trimmedTitle });
      onClose();
      onSuccess(project.id, { initialPrompt: trimmedPrompt });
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
  }, [
    title,
    prompt,
    m.projectNameError,
    m.projectPromptError,
    onClose,
    onSuccess,
  ]);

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
        className="relative z-10 flex max-h-[min(90vh,720px)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-xl"
      >
        <div className="relative aspect-[2.35/1] w-full shrink-0">
          <Image
            src="/images/new-script-hero.png"
            alt=""
            fill
            className="object-cover"
            sizes="(max-width: 32rem) 100vw, 32rem"
            priority
          />
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col px-6 pb-6 pt-5">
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

          <div className="mt-5 min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
            <label className="block text-sm font-semibold text-foreground">
              {m.nameLabel}
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) void submit();
                }}
                placeholder={m.namePlaceholder}
                autoFocus
                className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-base outline-none ring-primary/30 transition-shadow placeholder:text-muted-foreground/60 focus:border-primary/40 focus:ring-2"
              />
            </label>

            <label className="block text-sm font-semibold text-foreground">
              {m.promptLabel}
              <textarea
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={m.promptPlaceholder}
                rows={5}
                className="mt-2 w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-base leading-relaxed outline-none ring-primary/30 transition-shadow placeholder:text-muted-foreground/60 focus:border-primary/40 focus:ring-2"
              />
            </label>
          </div>

          {error ? (
            <p className="mt-3 shrink-0 text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="mt-5 flex shrink-0 justify-end">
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
