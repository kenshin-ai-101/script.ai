"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import type { User } from "@supabase/supabase-js";

import { useProjectScript } from "@/components/app/project/project-script-context";
import { useDictionary } from "@/i18n/dictionary-context";
import { MODULE_DEMO_ASSETS } from "@/lib/constants";
import type { ProjectCoverMeta } from "@/lib/laper-loro";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type CoverFieldKey = "coverDate" | "coverContact" | "coverDraftInfo";

type EditableFieldProps = {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  className?: string;
  inputClassName?: string;
  multiline?: boolean;
};

/** Click-to-edit field — matches production CoverPreview. */
function EditableField({
  value,
  placeholder,
  onChange,
  className = "",
  inputClassName = "",
  multiline = false,
}: EditableFieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const commit = useCallback(() => {
    setEditing(false);
    if (draft !== value) onChange(draft);
  }, [draft, onChange, value]);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (event.key !== "Enter" || multiline) return;
      event.preventDefault();
      event.currentTarget.blur();
    },
    [multiline],
  );

  if (editing) {
    const sharedProps = {
      value: draft,
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setDraft(event.target.value),
      onBlur: commit,
      onKeyDown,
      placeholder,
      "aria-label": placeholder || "Editable field",
      className: `border-b border-muted-foreground/30 bg-transparent text-center text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${inputClassName}`,
      style: multiline ? { resize: "none" as const } : undefined,
    };

    return multiline ? (
      <textarea {...sharedProps} />
    ) : (
      <input type="text" {...sharedProps} />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      className={`cursor-pointer rounded px-2 py-1 transition-colors hover:bg-accent ${className}`}
      aria-label={placeholder || "Editable field"}
    >
      {value || (
        <span className="text-muted-foreground italic">{placeholder}</span>
      )}
    </button>
  );
}

/** Production script cover — inline title page stored in Loro project meta. */
export function ScriptCoverView({ title }: { title: string }) {
  const { dict, locale } = useDictionary();
  const c = dict.app.project.cover;
  const { projectDoc, persist } = useProjectScript();
  const [writerName, setWriterName] = useState("Writer");

  const [projectTitle, setProjectTitle] = useState("");
  const [projectAuthor, setProjectAuthor] = useState("");
  const [coverDate, setCoverDate] = useState("");
  const [coverContact, setCoverContact] = useState("");
  const [coverDraftInfo, setCoverDraftInfo] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      const user = data.user as User | null;
      const name =
        (user?.user_metadata?.full_name as string | undefined) ||
        (user?.user_metadata?.nickname as string | undefined) ||
        user?.email?.split("@")[0];
      if (name) setWriterName(name);
    });
  }, []);

  useEffect(() => {
    if (!projectDoc) return;
    const meta = projectDoc.getCoverMeta();
    setProjectTitle(meta.projectTitle ?? title);
    setProjectAuthor(meta.projectAuthor ?? "");
    setCoverDate(meta.coverDate ?? "");
    setCoverContact(meta.coverContact ?? "");
    setCoverDraftInfo(meta.coverDraftInfo ?? "");
  }, [projectDoc, title]);

  const defaultDateLabel = useMemo(
    () =>
      new Date().toLocaleDateString(locale === "zh" ? "zh-CN" : locale, {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    [locale],
  );

  const saveMeta = useCallback(
    async (patch: ProjectCoverMeta) => {
      if (!projectDoc) return;
      projectDoc.updateCoverMeta(patch);
      await persist();
    },
    [projectDoc, persist],
  );

  const updateTitle = useCallback(
    (value: string) => {
      setProjectTitle(value);
      void saveMeta({ projectTitle: value });
    },
    [saveMeta],
  );

  const updateAuthor = useCallback(
    (value: string) => {
      setProjectAuthor(value);
      void saveMeta({ projectAuthor: value });
    },
    [saveMeta],
  );

  const updateCoverField = useCallback(
    (key: CoverFieldKey, value: string) => {
      if (key === "coverDate") setCoverDate(value);
      if (key === "coverContact") setCoverContact(value);
      if (key === "coverDraftInfo") setCoverDraftInfo(value);
      void saveMeta({ [key]: value });
    },
    [saveMeta],
  );

  const displayTitle = projectTitle.trim() || title || "UNTITLED";
  const displayAuthor = projectAuthor.trim() || writerName;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[51rem] py-8">
        <div className="relative flex h-[66rem] flex-col overflow-hidden bg-muted shadow-lg">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage: `url(${MODULE_DEMO_ASSETS.onepageBackground})`,
              backgroundRepeat: "repeat",
              mixBlendMode: "multiply",
              filter: "contrast(1.2)",
            }}
          />
          <div className="relative z-10 flex flex-1 items-center justify-center">
            <div className="text-center text-foreground">
              <h1 className="mb-8 text-2xl font-bold uppercase tracking-wider text-foreground">
                <EditableField
                  value={displayTitle}
                  placeholder={c.titlePlaceholder}
                  onChange={updateTitle}
                  inputClassName="text-2xl font-bold uppercase tracking-wider"
                />
              </h1>
              <p className="mb-2 text-lg text-foreground">{c.writtenBy}</p>
              <p className="text-xl text-foreground">
                <EditableField
                  value={displayAuthor}
                  placeholder={c.authorPlaceholder}
                  onChange={updateAuthor}
                  inputClassName="text-xl"
                />
              </p>
            </div>
          </div>
          <div className="relative z-10 flex items-end justify-between px-12 pb-12">
            <div className="text-left text-sm text-foreground">
              <div className="mb-1">
                <EditableField
                  value={coverDate}
                  placeholder={defaultDateLabel}
                  onChange={(value) => updateCoverField("coverDate", value)}
                  inputClassName="text-sm text-left"
                  className="text-left"
                />
              </div>
              <div className="text-muted-foreground">
                <EditableField
                  value={coverContact}
                  placeholder={c.contactPlaceholder}
                  onChange={(value) => updateCoverField("coverContact", value)}
                  inputClassName="text-sm text-left"
                  className="text-left"
                />
              </div>
            </div>
            <div className="text-right text-sm text-foreground">
              <EditableField
                value={coverDraftInfo}
                placeholder={c.draftPlaceholder}
                onChange={(value) => updateCoverField("coverDraftInfo", value)}
                inputClassName="text-sm text-right"
                className="text-right"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
