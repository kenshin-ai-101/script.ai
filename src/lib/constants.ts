export const ASSETS = {
  /** Local copy — Next.js `/_next/image` cannot optimize remote SVG (400). */
  logo: "/brand/logo.svg",
  heroPoster:
    "https://imagedelivery.net/1W11ZO-eGbuX7N6NEDrE4Q/bgv-poster/public",
  heroVideo: "https://r2.laper.ai/laper-web-assets/bgv.mp4",
} as const;

/** AI Script Advisor Team showcase — local copies avoid imagedelivery 400 via /_next/image. */
export const MODULE_DEMO_ASSETS = {
  frameBackground: "/demo/landing-back-1.png",
  writingFrameBackground: "/demo/landing-back-2.png",
  relationsFrameBackground: "/demo/landing-back-3.png",
  storyboardFrameBackground: "/demo/landing-back-4.png",
  paperBackground: "/demo/paper-background.png",
  bitterMoonPoster: "/demo/landing-poster.jpg",
  characters: [
    "/demo/landing-oscar.jpg",
    "/demo/landing-mimi.jpg",
    "/demo/landing-nigel.jpg",
  ],
} as const;

/** Character accent colors for avatar gradients (production demo data). */
export const MODULE_DEMO_CHARACTER_COLORS = ["#4f46e5", "#dc2626", "#059669"] as const;

export const NAV_LINKS = [
  "Features",
  "Blog",
  "Docs",
  "Pricing",
  "More",
] as const;

export const HIGHLIGHTS = [
  {
    slug: "2025-11-16-why-ai-screenplay-editors-are-taking-over",
    version: "v0.8",
    title: "Why AI Screenplay Editors Are Taking Over Hollywood in 2025",
    excerpt:
      "Explore why AI screenplay editors are replacing traditional software in Hollywood. Discover the technological and cultural shifts driving mass adoption.",
    tag: "Industry Analysis",
    date: "Nov 16, 2025",
  },
  {
    slug: "2025-11-15-ai-screenplay-editor-success-stories",
    version: "v0.7",
    title: "AI Screenplay Editor Success Stories: Real Writers, Real Results",
    excerpt:
      "Discover how professional screenwriters use AI screenplay editors to accelerate their workflow, land deals, and win competitions in 2025.",
    tag: "Case Studies",
    date: "Nov 15, 2025",
  },
  {
    slug: "2025-11-14-ai-screenplay-editor-future-predictions",
    version: "v0.6",
    title: "The Future of AI Screenplay Editors: 2026-2030 Predictions",
    excerpt:
      "Explore future predictions for AI screenplay editors. Voice-to-script, VR writing rooms, multimodal AI, and what's next for screenwriting technology.",
    tag: "Future Tech",
    date: "Nov 14, 2025",
  },
  {
    slug: "2025-11-13-collaborative-screenwriting",
    version: "v0.5",
    title: "Collaborative Screenwriting in Real Time",
    excerpt:
      "How teams use Laper for live co-writing, comments, and version history across the full script.",
    tag: "Product",
    date: "Nov 13, 2025",
  },
] as const;
