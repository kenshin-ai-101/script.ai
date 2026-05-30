"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Loader2, Plus } from "lucide-react";

import { Logo } from "@/components/Logo";
import { useDictionary } from "@/i18n/dictionary-context";
import { LaperApiError } from "@/lib/laper-api";
import { openSubscriptionLimitModal } from "@/lib/modals/create-project-flow";
import { pathAfterCreateProject } from "@/lib/navigate-after-create-project";
import { localePath } from "@/lib/paths";
import { createAppProject } from "@/lib/projects";

function appNewPlaceholder(locale: string) {
  if (locale === "zh") return "从任何灵感或手头文件开始...";
  if (locale === "es") return "Empieza con cualquier inspiración o archivo...";
  return "Start from any inspiration or a file at hand...";
}

function AppNewFooter() {
  const { dict, locale } = useDictionary();
  const legalTerms = localePath(locale, "legal/terms");
  const legalPrivacy = localePath(locale, "legal/privacy");

  return (
    <footer className="absolute inset-x-0 bottom-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-6 text-[13px] text-muted-foreground">
      <span>Laper AI, Inc.</span>
      <span aria-hidden>·</span>
      <a
        href="https://chunxiang.ai"
        target="_blank"
        rel="noreferrer"
        className="transition-colors hover:text-foreground"
      >
        ChunXiangZhao (CEO)
      </a>
      <span aria-hidden>·</span>
      <span>Hubei, Wuhan</span>
      <span aria-hidden>·</span>
      <a
        href="mailto:zhaochunxiang@laper.ai"
        className="transition-colors hover:text-foreground"
      >
        zhaochunxiang@laper.ai
      </a>
      <a href={legalTerms} className="transition-colors hover:text-foreground">
        {dict.hero.terms}
      </a>
      <span aria-hidden>·</span>
      <a href={legalPrivacy} className="transition-colors hover:text-foreground">
        {dict.hero.privacy}
      </a>
    </footer>
  );
}

function AppNewComposer({
  onSubmit,
  disabled,
}: {
  onSubmit: (message: string) => Promise<boolean>;
  disabled?: boolean;
}) {
  const { locale } = useDictionary();
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canSend = draft.trim().length > 0 || files.length > 0;
  const blocked = disabled || !canSend;

  const fitTextAreaToContent = useCallback(() => {
    const textArea = textAreaRef.current;
    if (!textArea) return;
    textArea.style.height = "auto";
    textArea.style.height = `${textArea.scrollHeight}px`;
  }, []);

  useLayoutEffect(() => {
    fitTextAreaToContent();
  }, [draft, fitTextAreaToContent]);

  const submit = useCallback(async () => {
    const text = draft.trim();
    if (disabled || (!text && files.length === 0)) return;

    const fileSections = await Promise.all(
      files.map(async (file) => {
        const isTextLike =
          file.type.startsWith("text/") ||
          /\.(fdx|fountain|md|markdown|txt|json|csv)$/i.test(file.name);
        if (!isTextLike || file.size > 250_000) {
          return `# File: ${file.name}\n[File selected; content not embedded]`;
        }
        return `# File: ${file.name}\n${await file.text()}`;
      }),
    );
    const submitted = await onSubmit(
      [text, ...fileSections].filter(Boolean).join("\n\n"),
    );
    if (submitted) {
      setDraft("");
      setFiles([]);
    }
  }, [disabled, draft, files, onSubmit]);

  return (
    <div className="w-full max-w-[704px] rounded-3xl border border-border bg-card px-4 py-2.5 shadow-[0_6px_24px_rgba(15,23,42,0.08)]">
      <textarea
        ref={textAreaRef}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          fitTextAreaToContent();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            void submit();
          }
        }}
        placeholder={appNewPlaceholder(locale)}
        aria-label={appNewPlaceholder(locale)}
        rows={1}
        disabled={disabled}
        className="min-h-[30px] w-full resize-none overflow-hidden border-0 bg-transparent text-[18px] font-normal leading-[1.65] text-foreground outline-none placeholder:text-muted-foreground/60 disabled:opacity-60"
      />
      {files.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-2">
          {files.map((file) => (
            <span
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className="inline-flex max-w-[240px] items-center truncate rounded-full border border-border bg-muted/40 px-3 py-1 text-xs text-muted-foreground"
              title={file.name}
            >
              {file.name}
            </span>
          ))}
        </div>
      ) : null}
      <div className="flex h-8 items-center justify-between">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          disabled={disabled}
          onChange={(event) => {
            setFiles(Array.from(event.target.files ?? []));
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          className="inline-flex h-7 items-center gap-1.5 rounded-2xl border border-border bg-background px-3 text-sm text-foreground shadow-sm transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          <span>Files</span>
        </button>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={blocked}
          aria-label="Start creating"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-30"
        >
          {disabled ? (
            <Loader2 className="h-[17px] w-[17px] animate-spin" />
          ) : (
            <ArrowUp className="h-[17px] w-[17px]" />
          )}
        </button>
      </div>
    </div>
  );
}

function titleFromPrompt(message: string, fallback: string) {
  const firstLine =
    message
      .split(/\r?\n/)
      .map((line) =>
        line
          .replace(/^#+\s*File:\s*/i, "")
          .replace(/^#+\s*/, "")
          .trim(),
      )
      .find(Boolean) ?? fallback;
  return firstLine.length > 48
    ? `${firstLine.slice(0, 48).trim()}...`
    : firstLine;
}

export function AppNewChatView() {
  const router = useRouter();
  const { dict, locale } = useDictionary();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (message: string) => {
      const prompt = message.trim();
      if (!prompt) return false;
      setBusy(true);
      setError(null);
      try {
        const project = await createAppProject({
          title: titleFromPrompt(prompt, dict.app.list.newScript),
        });
        router.push(
          pathAfterCreateProject(locale, project.id, {
            initialPrompt: prompt,
            autoOpenCopilot: true,
          }),
        );
        return true;
      } catch (err) {
        if (err instanceof LaperApiError && err.isProjectLimitReached) {
          openSubscriptionLimitModal("project_limit");
          setBusy(false);
          return false;
        }
        setError(err instanceof Error ? err.message : dict.app.loginRequired);
        setBusy(false);
        return false;
      }
    },
    [dict.app.list.newScript, dict.app.loginRequired, locale, router],
  );

  return (
    <div className="relative flex h-full min-h-0 flex-col items-center justify-center px-6 pb-14">
      <div className="mb-9">
        <Logo size={34} showWordmark wordmarkClassName="text-[40px]" priority />
      </div>
      <AppNewComposer onSubmit={submit} disabled={busy} />
      {error ? (
        <div className="mt-3 w-full max-w-[704px] rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}
      <AppNewFooter />
    </div>
  );
}
