export type HighlightEntry = {
  slug: string;
  title: string;
  description: string;
  category: string;
  date: string;
  body: string[];
};

/** Featured highlight articles (newest first). */
export const HIGHLIGHT_ENTRIES: HighlightEntry[] = [
  {
    slug: "2025-11-16-why-ai-screenplay-editors-are-taking-over",
    title: "Why AI Screenplay Editors Are Taking Over Hollywood in 2025",
    description:
      "Explore why AI screenplay editors are replacing traditional software in Hollywood. Discover the technological and cultural shifts driving mass adoption.",
    category: "Industry Analysis",
    date: "2025-11-16",
    body: [
      "Studios and indie writers alike are adopting AI-native screenplay tools faster than legacy vendors expected—because the bottleneck moved from formatting to creative iteration.",
      "Modern editors keep full-script context, surface structure issues early, and let rooms collaborate without merge conflicts—advantages Final Draft-era tools were never built to solve.",
      "The shift is cultural as much as technical: writers want partners that accelerate drafts without flattening voice, and products that earn trust scene by scene.",
    ],
  },
  {
    slug: "2025-11-15-ai-screenplay-editor-success-stories",
    title: "AI Screenplay Editor Success Stories: Real Writers, Real Results",
    description:
      "Discover how professional screenwriters use AI screenplay editors to accelerate their workflow, land deals, and win competitions in 2025.",
    category: "Case Studies",
    date: "2025-11-15",
    body: [
      "Working writers report cutting outlining time in half when advisors understand characters, beats, and prior drafts in one workspace.",
      "Competition finalists use AI editors to stress-test act breaks and dialogue rhythm before sending to managers—not to replace their voice, but to sharpen it.",
      "The through-line: faster feedback loops, fewer version-control headaches, and more energy spent on story rather than tooling.",
    ],
  },
  {
    slug: "2025-11-14-ai-screenplay-editor-future-predictions",
    title: "The Future of AI Screenplay Editors: 2026-2030 Predictions",
    description:
      "Explore future predictions for AI screenplay editors. Voice-to-script, VR writing rooms, multimodal AI, and what's next for screenwriting technology.",
    category: "Future Tech",
    date: "2025-11-14",
    body: [
      "Voice-to-script and multimodal storyboards will collapse the gap between writers' rooms and pre-visualization.",
      "Expect AI editors to reason across scripts, lookbooks, and budgets—helping producers answer 'can we shoot this?' earlier in development.",
      "The winners will combine human authorship with machine memory: tools that remember your world bible and still ask before they rewrite a line.",
    ],
  },
  {
    slug: "2025-11-13-ai-screenplay-editor-market-trends-2025",
    title: "AI Screenplay Editor Market Trends: 2025 Industry Report",
    description:
      "Explore AI screenplay editor market growth, adoption rates, and future predictions for 2025.",
    category: "Industry Trends",
    date: "2025-11-13",
    body: [
      "Adoption curves mirror early cloud editors: teams trial on one project, then standardize once collaboration and export paths are proven.",
      "Pricing is shifting from perpetual licenses to usage-aware credits that align with AI inference costs and writer workflows.",
    ],
  },
];

export function getLatestHighlights(limit = 3) {
  return HIGHLIGHT_ENTRIES.slice(0, limit);
}

export function getHighlightBySlug(slug: string) {
  return HIGHLIGHT_ENTRIES.find((entry) => entry.slug === slug);
}
