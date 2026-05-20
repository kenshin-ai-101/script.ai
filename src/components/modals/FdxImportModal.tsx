"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, X } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import { buildImportPreview } from "@/lib/laper-script/import-plate";
import { LaperApiError } from "@/lib/laper-api";
import { openSubscriptionLimitModal } from "@/lib/modals/create-project-flow";
import { localePath } from "@/lib/paths";
import { projectScriptPath } from "@/lib/project-routes";
import {
  createAppProject,
  parseImportedFilename,
} from "@/lib/projects";

type FdxImportModalProps = {
  onClose: () => void;
};

export function FdxImportModal({ onClose }: FdxImportModalProps) {
  const { dict, locale } = useDictionary();
  const m = dict.app.modals.import;
  const close = dict.app.modals.close;
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [blockCount, setBlockCount] = useState(0);
  const [plateRoot, setPlateRoot] = useState<unknown | null>(null);
  const [format, setFormat] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onFile = useCallback(
    async (file: File) => {
      setError(null);
      try {
        const raw = await file.text();
        const parsedTitle = parseImportedFilename(file.name);
        const preview = buildImportPreview(file.name, raw, parsedTitle);
        setTitle(preview.title);
        setBlockCount(preview.blockCount);
        setPlateRoot(preview.plateRoot);
        setFormat(preview.format);
      } catch {
        setError(m.error);
        setPlateRoot(null);
      }
    },
    [m.error],
  );

  const confirm = async () => {
    if (!plateRoot) return;
    setBusy(true);
    try {
      const project = await createAppProject({
        title,
        plateRoot,
      });
      onClose();
      router.push(localePath(locale, projectScriptPath(project.id)));
    } catch (err) {
      if (err instanceof LaperApiError && err.isProjectLimitReached) {
        onClose();
        openSubscriptionLimitModal("project_limit");
        return;
      }
      setError(m.error);
    } finally {
      setBusy(false);
    }
  };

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
        aria-labelledby="import-title"
        className="relative z-10 w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="import-title" className="text-lg font-semibold text-foreground">
              {m.title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{m.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".fdx,.fountain,.txt,.md"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onFile(file);
            e.target.value = "";
          }}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border px-4 py-8 text-sm text-muted-foreground hover:border-primary/40 hover:bg-muted/50"
        >
          <FileUp className="h-5 w-5" />
          {m.chooseFile}
        </button>

        {plateRoot !== null && (
          <div className="mt-4 space-y-3">
            <label className="block text-xs font-medium text-muted-foreground">
              {m.titleLabel}
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </label>
            <p className="text-xs text-muted-foreground">
              {m.blocks.replace("{count}", String(blockCount))}
              {format ? ` · ${format.toUpperCase()}` : ""}
            </p>
          </div>
        )}

        {error && (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:bg-muted"
          >
            {m.cancel}
          </button>
          <button
            type="button"
            disabled={!plateRoot || busy}
            onClick={() => void confirm()}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {m.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
