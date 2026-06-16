export const MEETING_USERS = {
  chunxiang: {
    id: "chunxiang",
    name: "Zhao Chunxiang",
    avatar: "https://picsum.photos/id/64/100/100",
  },
  zeliang: {
    id: "zeliang",
    name: "Ze Liang",
    avatar: "https://picsum.photos/id/1025/100/100",
  },
  rick: {
    id: "rick",
    name: "Rick",
    avatar: "https://picsum.photos/id/237/100/100",
  },
} as const;

export type MeetingUserId = keyof typeof MEETING_USERS;

export const MEETING_META = {
  title: "laper.ai 79th meeting",
  datetime: "2025/11/02 10:59:30",
  views: "1 total views",
  id: "725 974 8228",
  attendees: "1 in total",
  duration: "38:01",
  summary:
    "The discussion focused on how to use AI technology to generate videos during the video production process. Liang Ze mentioned using cloud code and clock code for video splitting and script generation...",
  aiSummary:
    "The team discussed fundraising strategy, product shipping priorities, and whether accelerator programs align with Script's craft-first positioning.",
} as const;

export const MEETING_CHAPTERS = [
  { time: "01:00", title: "Exploration of AI Video..." },
  { time: "07:17", title: "Exploration of AI Video..." },
] as const;

export const MEETING_TRANSCRIPT = [
  {
    id: "m1",
    userId: "chunxiang" as const,
    timestamp: "00:15",
    text: "$2M minimum check. And the investor can't have backed ugly products before. Go check laper.ai — if they don't get it, we don't want their money.",
  },
  {
    id: "m2",
    userId: "zeliang" as const,
    timestamp: "00:23",
    text: "I'll handle all external talks. Associates can only say NO — they don't have YES authority. Don't waste time with gatekeepers.",
  },
  {
    id: "m3",
    userId: "rick" as const,
    timestamp: "00:45",
    text: "Are you two high? We haven't shipped v1 yet. Maybe build something before we play investors.",
  },
  {
    id: "m4",
    userId: "chunxiang" as const,
    timestamp: "01:02",
    text: "YC? Please. It's a baby bird with no digestive system — just shits everywhere randomly. 7% for a mass-produced logo and some office hours? Pass.",
  },
  {
    id: "m5",
    userId: "zeliang" as const,
    timestamp: "01:18",
    text: "Their network is real though. Demo Day exposure alone...",
  },
  {
    id: "m6",
    userId: "chunxiang" as const,
    timestamp: "01:35",
    text: "Exposure to whom? Other startups begging for intros? We don't need a support group. We need capital that understands craft.",
  },
  {
    id: "m7",
    userId: "rick" as const,
    timestamp: "01:52",
    text: "Can we focus on shipping? The auth bug has been live for a week.",
  },
  {
    id: "m8",
    userId: "chunxiang" as const,
    timestamp: "02:10",
    text: "Here's the math: 1% of startups succeed. 1% of investors have taste. Respect the numbers. We're fishing in a 0.01% pond.",
  },
  {
    id: "m9",
    userId: "zeliang" as const,
    timestamp: "02:28",
    text: "So we're looking for a unicorn investor to fund our unicorn startup. Very efficient.",
  },
  {
    id: "m10",
    userId: "chunxiang" as const,
    timestamp: "02:45",
    text: "Exactly. If they can't see genius, they don't deserve the cap table. I'd rather die broke than dilute to mediocrity.",
  },
  {
    id: "m11",
    userId: "rick" as const,
    timestamp: "03:02",
    text: "...I'm gonna go fix that bug now.",
  },
] as const;

export const MEETING_SETTINGS = [
  { id: "language", labelKey: "language", defaultOn: true },
  { id: "speakerLabels", labelKey: "speakerLabels", defaultOn: true },
  { id: "autoChapter", labelKey: "autoChapter", defaultOn: false },
  { id: "smartSummary", labelKey: "smartSummary", defaultOn: true },
] as const;

export type RightPanelTab = "Transcription" | "Minutes" | "Settings02" | "AI";
