"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  Copy,
  Eye,
  Heart,
  MessageCircle,
  Send,
  X,
} from "lucide-react";
import { MainPageLayout } from "@/components/app/MainPageLayout";
import { StackedProjectCard } from "@/components/app/ScriptCardFrame";
import { PROJECT_CARD_GRID_STYLE } from "@/components/app/script-card-dimensions";
import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  copyCommunityProject,
  createCommunityComment,
  getCommunityProjectDetail,
  isLaperApiEnabled,
  likeCommunityProject,
  listCommunityComments,
  listCommunityProjects,
  type CommunityComment,
  type CommunityProject,
  unlikeCommunityProject,
} from "@/lib/laper-api";
import { bindLaperApiSession } from "@/lib/projects";

export function CommunityView() {
  const { dict, locale } = useDictionary();
  const c = dict.app.community;
  const hydrated = useHydrated();
  const apiEnabled = isLaperApiEnabled();
  const [items, setItems] = useState<CommunityProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CommunityProject | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [commentText, setCommentText] = useState("");

  const refresh = useCallback(async () => {
    if (!isLaperApiEnabled()) {
      setLoading(false);
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await bindLaperApiSession();
      const data = await listCommunityProjects({ sort: "hot", page_size: 24 });
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : c.loadError);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [c.loadError]);

  const openProject = useCallback(async (project: CommunityProject) => {
    setSelected(project);
    setComments([]);
    setCommentText("");
    setDetailLoading(true);
    try {
      await bindLaperApiSession();
      const [detail, commentData] = await Promise.all([
        getCommunityProjectDetail(project.id),
        listCommunityComments(project.id),
      ]);
      setSelected(detail);
      setComments(commentData.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : c.loadError);
    } finally {
      setDetailLoading(false);
    }
  }, [c.loadError]);

  useEffect(() => {
    if (!hydrated) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on hydration, same app-list pattern as adjacent views.
    void refresh();
  }, [hydrated, refresh]);

  const closeDetail = () => {
    setSelected(null);
    setComments([]);
    setCommentText("");
  };

  const submitComment = async () => {
    if (!selected || !commentText.trim()) return;
    const created = await createCommunityComment(selected.id, commentText);
    setComments((rows) => [...rows, created]);
    setCommentText("");
    setSelected((project) =>
      project
        ? {
            ...project,
            comment_count: (project.comment_count ?? comments.length) + 1,
          }
        : project,
    );
    void refresh();
  };

  const toggleLike = async () => {
    if (!selected) return;
    const liked = Boolean(selected.liked_by_me);
    await (liked ? unlikeCommunityProject : likeCommunityProject)(selected.id);
    setSelected({
      ...selected,
      liked_by_me: !liked,
      like_count: Math.max(0, (selected.like_count ?? 0) + (liked ? -1 : 1)),
    });
    void refresh();
  };

  const copyProject = async () => {
    if (!selected) return;
    const result = await copyCommunityProject(selected.id);
    if (result.copied !== false) {
      setSelected({
        ...selected,
        copy_count: (selected.copy_count ?? 0) + 1,
      });
    }
    void refresh();
  };

  if (!hydrated) {
    return (
      <MainPageLayout title={dict.app.shell.community}>
        <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
      </MainPageLayout>
    );
  }

  if (!apiEnabled) {
    return (
      <MainPageLayout title={dict.app.shell.community}>
        <p className="text-sm text-muted-foreground">{c.apiRequired}</p>
      </MainPageLayout>
    );
  }

  return (
    <MainPageLayout title={dict.app.shell.community}>
      {error && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{c.empty}</p>
      ) : (
        <div style={PROJECT_CARD_GRID_STYLE}>
          {items.map((project) => (
            <CommunityCard
              key={project.id}
              project={project}
              emptySubtitle={dict.app.list.projectCardEmptySubtitle}
              labels={c}
              onOpen={() => void openProject(project)}
            />
          ))}
        </div>
      )}

      {selected && (
        <CommunityDetailDialog
          project={selected}
          labels={c}
          locale={locale}
          comments={comments}
          commentText={commentText}
          detailLoading={detailLoading}
          onClose={closeDetail}
          onCommentTextChange={setCommentText}
          onLike={() => void toggleLike()}
          onCopy={() => void copyProject()}
          onSubmitComment={() => void submitComment()}
        />
      )}
    </MainPageLayout>
  );
}

function CommunityCard({
  project,
  emptySubtitle,
  labels,
  onOpen,
}: {
  project: CommunityProject;
  emptySubtitle: string;
  labels: (typeof import("@/messages/en.json"))["app"]["community"];
  onOpen: () => void;
}) {
  const author = project.author?.trim() || labels.anonymous;
  const initials = (project.author_initials?.trim() || author).slice(0, 2).toUpperCase();
  const description = project.description?.trim() || emptySubtitle;

  return (
    <StackedProjectCard onClick={onOpen}>
      <div className="mb-2">
        <h3 className="line-clamp-2 text-base font-semibold text-foreground">
          {project.title || "Untitled"}
        </h3>
      </div>
      <div className="mb-3 flex-1">
        <p className="line-clamp-4 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
            {initials}
          </span>
          <span className="truncate text-[11px] text-muted-foreground">
            {author}
          </span>
        </div>
        <span className="shrink-0 rounded-full border border-border px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
          {labels.publicProject}
        </span>
      </div>
    </StackedProjectCard>
  );
}

function CommunityDetailDialog({
  project,
  labels,
  locale,
  comments,
  commentText,
  detailLoading,
  onClose,
  onCommentTextChange,
  onLike,
  onCopy,
  onSubmitComment,
}: {
  project: CommunityProject;
  labels: (typeof import("@/messages/en.json"))["app"]["community"];
  locale: string;
  comments: CommunityComment[];
  commentText: string;
  detailLoading: boolean;
  onClose: () => void;
  onCommentTextChange: (value: string) => void;
  onLike: () => void;
  onCopy: () => void;
  onSubmitComment: () => void;
}) {
  const author = project.author?.trim() || labels.anonymous;
  const initials = (project.author_initials?.trim() || author).slice(0, 2).toUpperCase();
  const commentCount = project.comment_count ?? comments.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 py-8"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={project.title || labels.communityDetail}
        className="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start gap-4 border-b border-border px-6 py-5">
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 text-xl font-semibold text-foreground">
              {project.title || "Untitled"}
            </h2>
            <div className="mt-3 flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {initials}
              </span>
              <span className="text-sm text-muted-foreground">{author}</span>
            </div>
          </div>
          <button
            type="button"
            aria-label={labels.close}
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Metric icon={<Eye className="h-4 w-4" />} value={project.view_count ?? 0} label={labels.views} />
            <button
              type="button"
              onClick={onLike}
              className="rounded-lg border border-border px-3 py-3 text-left hover:bg-muted"
            >
              <MetricContent
                icon={<Heart className={`h-4 w-4 ${project.liked_by_me ? "fill-primary text-primary" : ""}`} />}
                value={project.like_count ?? 0}
                label={labels.likes}
              />
            </button>
            <Metric icon={<Copy className="h-4 w-4" />} value={project.copy_count ?? 0} label={labels.copies} />
            <Metric icon={<MessageCircle className="h-4 w-4" />} value={commentCount} label={labels.comments} />
          </div>

          {project.description?.trim() ? (
            <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {project.description}
            </p>
          ) : null}

          <div className="mt-6">
            <div className="flex items-end justify-between gap-3">
              <h3 className="text-base font-medium text-foreground">
                {labels.comments}
              </h3>
              <p className="text-xs text-muted-foreground">
                {commentCount} {labels.comments}
              </p>
            </div>

            <div className="mt-3 flex gap-2">
              <textarea
                value={commentText}
                onChange={(event) => onCommentTextChange(event.target.value)}
                placeholder={labels.commentPlaceholder}
                rows={2}
                className="min-h-16 flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-primary"
              />
              <button
                type="button"
                onClick={onSubmitComment}
                disabled={!commentText.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={labels.send}
              >
                <Send className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {detailLoading ? (
                <p className="text-sm text-muted-foreground">{labels.loading}</p>
              ) : comments.length === 0 ? (
                <p className="text-sm text-muted-foreground">{labels.noComments}</p>
              ) : (
                comments.map((comment) => (
                  <CommentRow key={comment.id} comment={comment} locale={locale} />
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 justify-end border-t border-border px-6 py-4">
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Copy className="h-4 w-4" />
            {labels.copy}
          </button>
        </div>
      </section>
    </div>
  );
}

function Metric({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="rounded-lg border border-border px-3 py-3">
      <MetricContent icon={icon} value={value} label={label} />
    </div>
  );
}

function MetricContent({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      {icon}
      <span className="text-sm font-medium text-foreground">{value}</span>
      <span className="text-xs">{label}</span>
    </div>
  );
}

function CommentRow({
  comment,
  locale,
}: {
  comment: CommunityComment;
  locale: string;
}) {
  const author = comment.author?.trim() || "User";
  const initials = author.slice(0, 2).toUpperCase();
  const createdAt = comment.created_at
    ? new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(comment.created_at))
    : null;

  return (
    <article className="flex gap-3 rounded-lg border border-border/70 px-3 py-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
        {initials}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-medium text-foreground">{author}</span>
          {createdAt ? (
            <span className="text-xs text-muted-foreground">{createdAt}</span>
          ) : null}
        </div>
        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
          {comment.content}
        </p>
      </div>
    </article>
  );
}
