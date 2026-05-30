"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { X } from "lucide-react";

import { useCreateProjectOverlay } from "@/components/app/project/create-project-overlay-context";
import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import { LaperApiError } from "@/lib/laper-api";
import { createAppProject } from "@/lib/projects";
import { openSubscriptionLimitModal } from "@/lib/modals/create-project-flow";
import type { AfterCreateProjectOptions } from "@/lib/navigate-after-create-project";

type NewProjectModalProps = {
  onSuccess: (projectId: string, options?: AfterCreateProjectOptions) => void;
  quotaPrechecked?: boolean;
  onClose: () => void;
};

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function NewProjectModal({
  onSuccess,
  quotaPrechecked = false,
  onClose,
}: NewProjectModalProps) {
  const { dict } = useDictionary();
  const m = dict.app.modals.newProject;
  const close = dict.app.modals.close;
  const { setPhase } = useCreateProjectOverlay();
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
    setSubmitting(true);
    setPhase("bootstrapping");

    try {
      const project = await createAppProject({
        title: trimmedTitle,
        skipQuotaCheck: quotaPrechecked,
      });
      setPhase("readyLocal");
      await wait(350);
      setPhase("readySynced");
      await wait(550);
      onClose();
      onSuccess(project.id, {
        initialPrompt: trimmedPrompt,
        autoOpenCopilot: true,
        showCreateSuccessToast: true,
      });
    } catch (err) {
      setPhase(null);
      setSubmitting(false);
      if (err instanceof LaperApiError && err.isProjectLimitReached) {
        onClose();
        openSubscriptionLimitModal("project_limit");
        return;
      }
      setError(err instanceof Error ? err.message : m.projectNameError);
    }
  }, [
    title,
    prompt,
    quotaPrechecked,
    m.projectNameError,
    m.projectPromptError,
    onClose,
    onSuccess,
    setPhase,
  ]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={close}
        onClick={submitting ? undefined : onClose}
      />
      <div
        role="dialog"
        aria-modal
        aria-labelledby="new-project-title"
        className="relative z-10 flex max-h-[min(92vh,760px)] w-full max-w-[570px] flex-col overflow-hidden rounded-[22px] border border-[#eef1ef] bg-white shadow-[0_2px_5px_rgba(23,26,25,0.06),0_16px_40px_rgba(23,26,25,0.10)]"
      >
        <div className="relative aspect-[2.78/1] w-full shrink-0 bg-[#d7e7e3]">
          <Image
            src="/images/new-script-hero-photo.jpg"
            alt=""
            fill
            className="object-cover"
            sizes="(max-width: 570px) 100vw, 570px"
            priority
          />
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col px-6 pb-6 pt-7 sm:px-8 sm:pb-7">
          <button
            type="button"
            className="absolute right-4 top-4 rounded-full p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            aria-label={close}
            onClick={onClose}
            disabled={submitting}
          >
            <X className="h-4 w-4" />
          </button>

          <h2
            id="new-project-title"
            className="pr-8 text-[22px] font-semibold leading-tight text-foreground"
          >
            {m.title}
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            {m.description}
          </p>

          <div className="mt-7 min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
            <label className="block text-[13px] font-semibold text-foreground">
              {m.nameLabel}
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !submitting) void submit();
                }}
                placeholder={m.namePlaceholder}
                autoFocus
                disabled={submitting}
                className="mt-2 w-full rounded-xl border border-[#d9e3de] bg-white px-4 py-3 text-base outline-none ring-primary/20 transition-[border-color,box-shadow] placeholder:text-muted-foreground/55 focus:border-primary/70 focus:shadow-[0_0_0_4px_rgba(26,74,53,0.10),0_10px_24px_rgba(26,74,53,0.14)] disabled:opacity-60"
              />
            </label>

            <label className="block text-[13px] font-semibold text-foreground">
              {m.promptLabel}
              <textarea
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={m.promptPlaceholder}
                rows={5}
                disabled={submitting}
                className="mt-2 w-full resize-y rounded-xl border border-[#d9e3de] bg-white px-4 py-3 text-base leading-relaxed outline-none ring-primary/20 transition-[border-color,box-shadow] placeholder:text-muted-foreground/55 focus:border-primary/70 focus:shadow-[0_0_0_4px_rgba(26,74,53,0.10),0_10px_24px_rgba(26,74,53,0.14)] disabled:opacity-60"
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
              className="h-9 rounded-full bg-[#2d654f] px-6 text-[13px] shadow-none hover:bg-[#285a47]"
              disabled={submitting}
              loading={submitting}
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
