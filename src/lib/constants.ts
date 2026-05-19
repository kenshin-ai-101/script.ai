export const ASSETS = {
  /** Local copy — Next.js `/_next/image` cannot optimize remote SVG (400). */
  logo: "/brand/logo.svg",
  heroPoster:
    "https://imagedelivery.net/1W11ZO-eGbuX7N6NEDrE4Q/bgv-poster/public",
  heroVideo: "https://r2.laper.ai/laper-web-assets/bgv.mp4",
  loginSideVideo: "https://r2.laper.ai/laper-web-assets/loginside.mp4",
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
