export type ChangelogEntry = {
  slug: string;
  version: string;
  date: string;
  title: string;
  category: string;
  description: string;
  body: string[];
};

/** Production changelog entries (newest first). */
export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    slug: "2026-01-09-v0-4-1",
    version: "0.4.1",
    date: "Jan 9, 2026",
    title: "Script 0.4.1 - Design System Refinement",
    category: "Product Update",
    description:
      "Polished typography, spacing, and component tokens across the marketing site and app shell.",
    body: [
      "This release tightens the design system that powers Script's marketing pages and in-app chrome—better contrast, calmer motion, and more consistent spacing at every breakpoint.",
      "We refined button states, border treatments, and muted surfaces so dense screenplay UI stays readable during long writing sessions.",
    ],
  },
  {
    slug: "2026-01-05-v0-4-0",
    version: "0.4.0",
    date: "Jan 5, 2026",
    title: "Script 0.4.0 - Project Intelligence",
    category: "Product Update",
    description:
      "Smarter project context for AI advisors—beats, characters, and locations stay in sync with the script.",
    body: [
      "Project intelligence now threads story structure into advisor prompts so suggestions respect your latest draft, not a stale snapshot.",
      "Writers get faster answers about character arcs, scene pacing, and production prep without leaving the editor.",
    ],
  },
  {
    slug: "2025-11-23-v0-3-0",
    version: "0.3.0",
    date: "Nov 23, 2025",
    title: "Script 0.3.0 - Localization & Polish",
    category: "Product Update",
    description:
      "English, Chinese, and Spanish marketing surfaces plus improved locale routing.",
    body: [
      "Localized navigation, pricing, and release notes ship together so global teams see the same product story.",
      "We also smoothed onboarding copy and empty states across the writers' room shell.",
    ],
  },
  {
    slug: "2025-11-15-v0-2-0",
    version: "0.2.0",
    date: "Nov 15, 2025",
    title: "Script 0.2.0 - WorkSpace Evolution",
    category: "Product Update",
    description:
      "A clearer project hub for scripts, breakdowns, storyboards, and cast in one workspace.",
    body: [
      "WorkSpace groups every pre-production artifact around the screenplay so you can jump between outline, breakdown, and boards without losing context.",
      "Navigation, previews, and advisor entry points were redesigned for teams juggling multiple drafts.",
    ],
  },
  {
    slug: "2025-11-10-v0-1-0",
    version: "0.1.0",
    date: "Nov 10, 2025",
    title: "Script 0.1.0 - Foundation",
    category: "Product Update",
    description:
      "Core screenplay editor, advisor team, and collaboration primitives land in beta.",
    body: [
      "The foundation release introduces the AI Script Advisor Team, industry formatting, and real-time co-writing backed by CRDT sync.",
      "Teams can comment, review, and iterate on the same script with sub-second presence updates.",
    ],
  },
  {
    slug: "2025-10-06-v0-0-1",
    version: "0.0.1",
    date: "Oct 6, 2025",
    title: "Script 0.0.1 - Initial Alpha Release",
    category: "Product Update",
    description:
      "The first alpha of our AI-powered screenplay collaboration platform.",
    body: [
      "We're excited to introduce Script 0.0.1, the first alpha release of our AI-powered screenplay collaboration platform.",
      "This release marks the beginning of our journey to revolutionize how screenwriters work together—with real-time collaboration, professional formatting, and context-aware AI assistance.",
    ],
  },
];

export function getLatestChangelog(limit = 4) {
  return CHANGELOG_ENTRIES.slice(0, limit);
}

export function getChangelogBySlug(slug: string) {
  return CHANGELOG_ENTRIES.find((entry) => entry.slug === slug);
}
