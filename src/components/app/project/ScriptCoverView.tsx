"use client";

import { useEffect, useState } from "react";

import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import type { ProjectCoverMeta } from "@/lib/laper-loro/schema";

/** Production script cover — fields stored in Loro project meta. */
export function ScriptCoverView({ title }: { title: string }) {
  const { dict } = useDictionary();
  const p = dict.app.project;
  const c = dict.app.project.cover;
  const { projectDoc, persist } = useProjectScript();

  const [draft, setDraft] = useState<ProjectCoverMeta>({});
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    if (!projectDoc) return;
    const meta = projectDoc.getCoverMeta();
    setDraft({
      projectTitle: meta.projectTitle ?? title,
      projectDescription: meta.projectDescription ?? "",
      projectAuthor: meta.projectAuthor ?? "",
      projectGenre: meta.projectGenre ?? "",
      projectSynopsis: meta.projectSynopsis ?? "",
      coverDate: meta.coverDate ?? "",
      coverContact: meta.coverContact ?? "",
      coverDraftInfo: meta.coverDraftInfo ?? "",
    });
  }, [projectDoc, title]);

  const save = async () => {
    if (!projectDoc) return;
    setSaveState("saving");
    projectDoc.updateCoverMeta(draft);
    await persist();
    setSaveState("saved");
    window.setTimeout(() => setSaveState("idle"), 1200);
  };

  const displayTitle = draft.projectTitle?.trim() || title || p.scriptTitle;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-3 md:p-4">
        <div className="mx-auto flex h-full min-h-[28rem] max-w-2xl flex-col overflow-hidden rounded-lg border border-border/20 bg-card shadow-[var(--shadow-lg)]">
          <div className="flex flex-1 flex-col justify-center gap-8 p-10 md:p-16">
            <div className="text-center">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                {p.viewModes.cover}
              </p>
              <h2 className="mt-4 font-screenplay text-3xl font-semibold uppercase tracking-wide text-foreground md:text-4xl">
                {displayTitle}
              </h2>
              {draft.projectAuthor ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  {draft.projectAuthor}
                </p>
              ) : null}
              {draft.coverDraftInfo ? (
                <p className="mt-2 text-xs uppercase tracking-widest text-muted-foreground">
                  {draft.coverDraftInfo}
                </p>
              ) : null}
              {draft.coverDate ? (
                <p className="mt-1 text-xs text-muted-foreground">{draft.coverDate}</p>
              ) : null}
            </div>

            <form
              className="grid gap-3 border-t border-border/40 pt-8"
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              <CoverField
                label={c.title}
                value={draft.projectTitle ?? ""}
                onChange={(v) => setDraft((d) => ({ ...d, projectTitle: v }))}
              />
              <CoverField
                label={c.author}
                value={draft.projectAuthor ?? ""}
                onChange={(v) => setDraft((d) => ({ ...d, projectAuthor: v }))}
              />
              <CoverField
                label={c.draftInfo}
                value={draft.coverDraftInfo ?? ""}
                onChange={(v) => setDraft((d) => ({ ...d, coverDraftInfo: v }))}
              />
              <CoverField
                label={c.date}
                value={draft.coverDate ?? ""}
                onChange={(v) => setDraft((d) => ({ ...d, coverDate: v }))}
              />
              <CoverField
                label={c.contact}
                value={draft.coverContact ?? ""}
                onChange={(v) => setDraft((d) => ({ ...d, coverContact: v }))}
              />
              <CoverField
                label={c.genre}
                value={draft.projectGenre ?? ""}
                onChange={(v) => setDraft((d) => ({ ...d, projectGenre: v }))}
              />
              <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                {c.synopsis}
                <textarea
                  className="min-h-[80px] rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                  value={draft.projectSynopsis ?? ""}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, projectSynopsis: e.target.value }))
                  }
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <span className="text-xs text-muted-foreground">
                  {saveState === "saving"
                    ? dict.app.editor.saving
                    : saveState === "saved"
                      ? dict.app.editor.saved
                      : ""}
                </span>
                <button
                  type="submit"
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  {c.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

function CoverField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <input
        className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
