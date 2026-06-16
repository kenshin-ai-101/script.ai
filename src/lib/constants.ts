const IMAGE_DELIVERY = "https://imagedelivery.net/1W11ZO-eGbuX7N6NEDrE4Q";

export const ASSETS = {
  /** Local copy — Next.js `/_next/image` cannot optimize remote SVG (400). */
  logo: "/brand/logo.svg",
  heroPoster: `${IMAGE_DELIVERY}/bgv-poster/public`,
  heroVideo: "https://r2.laper.ai/laper-web-assets/bgv.mp4",
  /** Product UI screenshots cycled after the hero video ends (laper.ai VideoPreview). */
  heroSlides: [
    `${IMAGE_DELIVERY}/hero-1/public`,
    `${IMAGE_DELIVERY}/hero-2/public`,
  ] as const,
  loginSideVideo: "https://r2.laper.ai/laper-web-assets/loginside.mp4",
  /** Settings → Gift tab card art (production `Qi("/landing/landing_back_*")`). */
  giftCardMaster6m: `${IMAGE_DELIVERY}/landing/landing_back_1/public`,
  giftCardMaster1y: `${IMAGE_DELIVERY}/landing/landing_back_3/public`,
} as const;

/** AI Script Advisor Team showcase — local copies avoid imagedelivery 400 via /_next/image. */
export const MODULE_DEMO_ASSETS = {
  frameBackground: "/demo/landing-back-1.png",
  writingFrameBackground: "/demo/landing-back-2.png",
  relationsFrameBackground: "/demo/landing-back-3.png",
  storyboardFrameBackground: "/demo/landing-back-4.png",
  paperBackground: "/demo/paper-background.png",
  /** Script cover tab — production CoverPreview texture. */
  onepageBackground: `${IMAGE_DELIVERY}/textures/onepage_background/public`,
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
