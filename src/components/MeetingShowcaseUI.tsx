"use client";

import Image from "next/image";
import {
  Bookmark,
  Captions,
  ChevronLeft,
  FileText,
  GitBranch,
  Globe,
  Hash,
  LayoutGrid,
  Mail,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Scissors,
  Search,
  Settings2,
  Share2,
  Sparkles,
  Users,
  Video,
  Volume2,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  MEETING_CHAPTERS,
  MEETING_META,
  MEETING_SETTINGS,
  MEETING_TRANSCRIPT,
  MEETING_USERS,
  type RightPanelTab,
} from "@/lib/meeting-showcase";

export type MeetingShowcaseLabels = {
  transcription: string;
  minutes: string;
  settings: string;
  ai: string;
  serviceNotice: string;
  intelligentVersion: string;
  chapter: string;
  speaker: string;
  topic: string;
  recordingFree: string;
  askAi: string;
  more: string;
  minutesGenerating: string;
  minutesProcessing: string;
  aiPlaceholder: string;
  settingsLanguage: string;
  settingsSpeakerLabels: string;
  settingsAutoChapter: string;
  settingsSmartSummary: string;
};

type MeetingShowcaseUIProps = {
  labels: MeetingShowcaseLabels;
};

const TAB_TRANSCRIPTION: RightPanelTab = "Transcription";
const TAB_MINUTES: RightPanelTab = "Minutes";
const TAB_SETTINGS: RightPanelTab = "Settings02";
const TAB_AI: RightPanelTab = "AI";

const SETTINGS_LABEL_MAP: Record<
  (typeof MEETING_SETTINGS)[number]["labelKey"],
  keyof MeetingShowcaseLabels
> = {
  language: "settingsLanguage",
  speakerLabels: "settingsSpeakerLabels",
  autoChapter: "settingsAutoChapter",
  smartSummary: "settingsSmartSummary",
};

function SidebarDefault() {
  const iconClass =
    "mb-6 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-muted-foreground transition-all duration-300 hover:scale-105 hover:bg-muted hover:text-foreground";

  return (
    <aside className="absolute bottom-0 left-0 top-0 z-20 flex w-16 flex-col items-center border-r border-border py-6">
      <div className="mb-8 cursor-pointer rounded-full border border-dashed border-chart-4/50 p-1 transition-colors hover:border-primary">
        <div className="relative h-8 w-8 overflow-hidden rounded-full">
          <Image
            src="https://picsum.photos/id/338/100/100"
            alt=""
            width={32}
            height={32}
            className="h-full w-full object-cover grayscale transition-all duration-300 hover:grayscale-0"
          />
          <div className="pointer-events-none absolute inset-0 z-10 bg-primary/10 mix-blend-overlay" />
        </div>
      </div>

      <nav className="flex w-full flex-1 flex-col items-center">
        <div className={iconClass} aria-hidden>
          <Video className="h-5 w-5" strokeWidth={1.5} />
        </div>
        <div className={iconClass} aria-hidden>
          <Bookmark className="h-5 w-5" strokeWidth={1.5} />
        </div>
        <div className={iconClass} aria-hidden>
          <Users className="h-5 w-5" strokeWidth={1.5} />
        </div>
        <div
          className={`${iconClass} relative bg-accent text-primary shadow-lg shadow-primary/15 ring-1 ring-primary/20`}
          aria-hidden
        >
          <Captions className="h-5 w-5" strokeWidth={2.5} />
          <div className="absolute left-1 h-3 w-1 rounded-full bg-primary opacity-80" />
        </div>
      </nav>

      <div className="flex w-full flex-col items-center gap-1 pb-4">
        <div className={`${iconClass} relative`} aria-hidden>
          <Mail className="h-5 w-5" strokeWidth={1.5} />
          <div className="absolute -right-1 -top-1 h-2 w-2 rounded-full border-2 border-background bg-destructive" />
        </div>
        <div className={iconClass} aria-hidden>
          <Settings2 className="h-5 w-5" strokeWidth={1.5} />
        </div>
      </div>
    </aside>
  );
}

function VideoPlayer() {
  return (
    <div className="group relative w-full">
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-foreground shadow-lg ring-1 ring-background/5">
        <div className="absolute inset-0 opacity-20">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(color-mix(in srgb, var(--foreground) 3%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--foreground) 3%, transparent) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />
          <div
            className="absolute inset-0 bg-gradient-to-br from-black via-transparent to-primary/20"
            aria-hidden
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />

        <div className="absolute bottom-20 left-8 right-24 top-8 hidden origin-top-left scale-95 rounded-lg border border-white/10 bg-foreground p-4 font-mono opacity-90 shadow-2xl backdrop-blur-md lg:block">
          <div className="mb-3 flex items-center gap-2 border-b border-white/5 pb-2">
            <div className="h-2.5 w-2.5 rounded-full bg-muted-foreground/50" />
            <div className="h-2.5 w-2.5 rounded-full bg-muted-foreground/50" />
            <div className="h-2.5 w-2.5 rounded-full bg-muted-foreground/50" />
            <span className="ml-2 text-xs tracking-wide text-muted-foreground opacity-60">
              beats.md — cursor
            </span>
          </div>
          <div className="space-y-1.5 text-xs text-muted-foreground opacity-80">
            <div className="flex">
              <span className="w-8 select-none text-muted-foreground/30">88</span>
              <span className="text-chart-4">###</span> Beat 06 - Ma Yun Li A Li
            </div>
            <div className="flex">
              <span className="w-8 select-none text-muted-foreground/30">89</span>
              | Field | Content |
            </div>
            <div className="flex">
              <span className="w-8 select-none text-muted-foreground/30">90</span>
              |---|---|
            </div>
            <div className="flex">
              <span className="w-8 select-none text-muted-foreground/30">91</span>
              | **beat_id** | B06 |
            </div>
            <div className="flex">
              <span className="w-8 select-none text-muted-foreground/30">92</span>
              | **beat_name** | setup |
            </div>
            <div className="flex">
              <span className="w-8 select-none text-muted-foreground/30">93</span>
              | **duration** | 7 |
            </div>
            <div className="flex items-center">
              <span className="w-8 select-none text-muted-foreground/30">94</span>
              <span className="text-[var(--tech-green)]">Generating script...</span>
              <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-[var(--tech-green)]/50 align-middle" />
            </div>
          </div>
        </div>

        <button
          type="button"
          className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 shadow-lg backdrop-blur-sm transition-all hover:scale-105 hover:bg-white/10"
          aria-label="Play"
        >
          <Play className="ml-1 h-8 w-8 fill-current text-primary-foreground opacity-90" />
        </button>

        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-6 font-sans text-primary-foreground/90">
          <div className="group/progress relative mb-4 h-1 w-full cursor-pointer rounded-full bg-white/10">
            <div className="relative h-full w-[35%] rounded-full bg-chart-4">
              <div className="absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 scale-0 rounded-full bg-muted-foreground transition-transform group-hover/progress:scale-100" />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-3">
              <Pause className="h-4 w-4 fill-current" />
              <RotateCcw className="h-4 w-4" />
              <Volume2 className="h-4 w-4" />
              <span className="text-xs tabular-nums">
                8:00 / {MEETING_META.duration}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span>1.0x</span>
              <Captions className="h-4 w-4" />
              <Scissors className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TranscriptContent({ labels }: { labels: MeetingShowcaseLabels }) {
  return (
    <div className="relative flex h-full flex-col">
      <div className="sticky top-0 z-10 border-b border-border px-6 py-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2 py-1 text-xs font-bold uppercase tracking-[0.1em] text-primary">
            <Sparkles className="h-2.5 w-2.5 fill-current" />
            {labels.intelligentVersion}
          </span>
          <div className="flex items-center gap-3 text-muted-foreground">
            <Search className="h-3.5 w-3.5 cursor-pointer transition-colors hover:text-foreground" />
            <Pencil className="h-3.5 w-3.5 cursor-pointer transition-colors hover:text-foreground" />
          </div>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {MEETING_META.aiSummary}
        </p>
      </div>

      <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
        {MEETING_TRANSCRIPT.map((message, index) => {
          const user = MEETING_USERS[message.userId];
          return (
            <div
              key={message.id}
              className="group flex gap-5"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="relative mt-1 shrink-0">
                <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-border transition-all group-hover:border-chart-4">
                  <Image
                    src={user.avatar}
                    alt=""
                    width={40}
                    height={40}
                    className="h-full w-full object-cover contrast-125 grayscale sepia-[0.3] transition-all duration-500 group-hover:grayscale-0"
                  />
                  <div className="pointer-events-none absolute inset-0 z-10 bg-primary/10 mix-blend-overlay" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex items-baseline gap-2.5">
                  <span className="text-sm font-bold tracking-tight text-foreground">
                    {user.name}
                  </span>
                  <span className="font-mono text-xs tracking-wide text-muted-foreground opacity-70">
                    {message.timestamp}
                  </span>
                </div>
                <p className="text-base leading-relaxed text-muted-foreground transition-colors group-hover:text-foreground">
                  {message.text}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="absolute bottom-6 right-6 z-20">
        <button
          type="button"
          className="group flex items-center gap-2 rounded-full border border-primary/20 px-5 py-2.5 text-sm font-semibold text-primary shadow-lg transition-all hover:border-primary"
        >
          <Sparkles className="h-4 w-4 text-[var(--tech-green)] transition-transform group-hover:rotate-12" />
          <span className="bg-gradient-to-r from-primary to-[var(--tech-green-dark)] bg-clip-text text-transparent">
            {labels.askAi}
          </span>
        </button>
      </div>
    </div>
  );
}

function MinutesContent({ labels }: { labels: MeetingShowcaseLabels }) {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center text-muted-foreground">
      <div className="relative mb-6 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-border bg-muted">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(var(--muted-foreground) 1px, transparent 1px)",
            backgroundSize: "8px 8px",
          }}
        />
        <FileText className="relative z-10 h-8 w-8 text-muted-foreground" />
      </div>
      <p className="font-medium">{labels.minutesGenerating}</p>
      <span className="mt-2 text-xs">{labels.minutesProcessing}</span>
    </div>
  );
}

function SettingsContent({ labels }: { labels: MeetingShowcaseLabels }) {
  const [toggles, setToggles] = useState(() =>
    Object.fromEntries(
      MEETING_SETTINGS.map((item) => [item.id, item.defaultOn]),
    ) as Record<string, boolean>,
  );

  return (
    <div className="space-y-1 overflow-y-auto p-6 pt-12">
      {MEETING_SETTINGS.map((item) => {
        const label = labels[SETTINGS_LABEL_MAP[item.labelKey]];
        const on = toggles[item.id];
        return (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              setToggles((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
            }
            className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm transition-colors hover:bg-muted/60"
          >
            <span className="text-foreground">{label}</span>
            <span
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                on ? "bg-primary" : "bg-muted"
              }`}
              aria-hidden
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-background shadow transition-transform ${
                  on ? "left-[1.35rem]" : "left-0.5"
                }`}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}

function AiContent({ labels }: { labels: MeetingShowcaseLabels }) {
  return (
    <div className="flex h-full flex-col p-6 pt-12">
      <p className="mb-4 text-sm text-muted-foreground">{labels.aiPlaceholder}</p>
      <div className="mt-auto">
        <div className="flex items-center gap-2 rounded-full border border-border bg-muted px-4 py-2.5">
          <Sparkles className="h-4 w-4 shrink-0 text-primary" />
          <span className="text-sm text-muted-foreground">{labels.askAi}</span>
        </div>
      </div>
    </div>
  );
}

function RightPanel({
  labels,
  activeTab,
  onTabChange,
}: {
  labels: MeetingShowcaseLabels;
  activeTab: RightPanelTab;
  onTabChange: (tab: RightPanelTab) => void;
}) {
  const tabs = useMemo(
    () =>
      [
        { id: TAB_TRANSCRIPTION, label: labels.transcription, icon: FileText },
        { id: TAB_MINUTES, label: labels.minutes, icon: FileText },
        { id: TAB_SETTINGS, label: labels.settings, icon: Settings2 },
      ] as const,
    [labels],
  );

  return (
    <div className="z-20 flex w-full shrink-0 flex-col border-l border-border shadow-lg md:w-[420px]">
      <div className="flex items-center border-b border-border px-4 pt-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-all ${
                active
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:rounded-t-lg hover:bg-muted/50 hover:text-foreground"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? "text-primary" : ""}`}
                strokeWidth={1.75}
              />
              {tab.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onTabChange(TAB_AI)}
          className={`ml-auto flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-bold transition-all ${
            activeTab === TAB_AI
              ? "border-foreground bg-foreground text-background"
              : "border-transparent text-foreground hover:bg-accent"
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full ${
              activeTab === TAB_AI
                ? "bg-background text-foreground"
                : "bg-foreground text-background"
            }`}
          >
            <Sparkles className="h-2.5 w-2.5 fill-current" />
          </span>
          {labels.ai}
          <ChevronLeft className="h-3.5 w-3.5 rotate-180" />
        </button>

        <button
          type="button"
          className="ml-2 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted"
          aria-label="Panel layout"
        >
          <LayoutGrid className="h-[18px] w-[18px]" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between border-b border-chart-4/20 bg-accent/40 px-4 py-2 text-xs text-primary backdrop-blur-sm">
          <span className="font-medium tracking-wide">{labels.serviceNotice}</span>
        </div>

        <div className="relative h-full pt-10">
          {activeTab === TAB_TRANSCRIPTION && (
            <TranscriptContent labels={labels} />
          )}
          {activeTab === TAB_MINUTES && <MinutesContent labels={labels} />}
          {activeTab === TAB_SETTINGS && <SettingsContent labels={labels} />}
          {activeTab === TAB_AI && <AiContent labels={labels} />}
        </div>
      </div>
    </div>
  );
}

function DesktopMeetingUI({ labels }: { labels: MeetingShowcaseLabels }) {
  const [activeTab, setActiveTab] = useState<RightPanelTab>(TAB_TRANSCRIPTION);
  const [chapterTab, setChapterTab] = useState<"chapter" | "speaker" | "topic">(
    "chapter",
  );

  return (
    <div className="relative h-full w-full overflow-hidden font-sans text-foreground">
      <SidebarDefault />

      <main className="relative z-10 ml-16 flex h-full flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent bg-muted text-muted-foreground transition-colors hover:border-border hover:bg-accent hover:text-foreground"
              aria-label="Go back"
            >
              <ChevronLeft className="h-[18px] w-[18px]" />
            </button>
            <div>
              <div className="text-lg font-bold leading-tight tracking-tight text-foreground">
                {MEETING_META.title}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
                <span>{MEETING_META.datetime}</span>
                <span className="h-3 w-px bg-border" />
                <span>{MEETING_META.views}</span>
                <span className="h-3 w-px bg-border" />
                <span className="font-number tracking-wide">{MEETING_META.id}</span>
                <span className="ml-2 flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 text-muted-foreground">
                  <span className="h-3 w-3 rounded-full bg-chart-4 opacity-50" />
                  {MEETING_META.attendees}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Share"
            >
              <Share2 className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Language"
            >
              <Globe className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Branches"
            >
              <GitBranch className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="More options"
            >
              <MoreHorizontal className="h-[18px] w-[18px]" />
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <div className="min-w-0 flex-1 overflow-y-auto p-6 lg:p-10">
            <VideoPlayer />

            <p className="mb-2 mt-6 max-w-4xl text-sm leading-relaxed text-muted-foreground">
              {MEETING_META.summary}
              <button
                type="button"
                className="ml-1 cursor-pointer border-b border-primary/30 font-medium text-primary transition-colors hover:border-primary hover:text-foreground"
              >
                {labels.more}
              </button>
            </p>

            <div className="mb-8 mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setChapterTab("chapter")}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium shadow-sm transition-colors ${
                  chapterTab === "chapter"
                    ? "bg-foreground text-background hover:bg-primary"
                    : "border border-border bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Captions className="h-3.5 w-3.5" />
                {labels.chapter}
              </button>
              <button
                type="button"
                onClick={() => setChapterTab("speaker")}
                className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                  chapterTab === "speaker"
                    ? "bg-foreground text-background"
                    : "border-border bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                {labels.speaker}
              </button>
              <button
                type="button"
                onClick={() => setChapterTab("topic")}
                className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                  chapterTab === "topic"
                    ? "bg-foreground text-background"
                    : "border-border bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                {labels.topic}
              </button>
              <div className="flex-1" />
              <div className="flex items-center gap-1 rounded border border-accent bg-input/50 px-2 py-1 text-xs text-muted-foreground">
                {labels.recordingFree}
                <span className="flex h-3 w-3 items-center justify-center rounded-full border border-muted-foreground font-mono text-[10px]">
                  i
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
              {MEETING_CHAPTERS.map((chapter, index) => (
                <button
                  key={`${chapter.time}-${index}`}
                  type="button"
                  className="group cursor-pointer text-left"
                >
                  <div className="relative mb-3 aspect-video overflow-hidden rounded-lg border border-border bg-muted shadow-sm transition-all duration-300 group-hover:border-primary">
                    <div
                      className="h-full w-full opacity-30 transition-opacity group-hover:opacity-40"
                      style={{
                        backgroundImage:
                          index % 2 === 0
                            ? "radial-gradient(circle at 2px 2px, var(--muted-foreground) 1px, transparent 0)"
                            : "repeating-linear-gradient(45deg, var(--border) 0px, var(--border) 1px, transparent 1px, transparent 10px)",
                        backgroundSize: index % 2 === 0 ? "16px 16px" : "auto",
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/10 to-transparent" />
                    <span className="absolute bottom-2 left-2 rounded border border-background/10 bg-foreground/80 px-1.5 py-0.5 font-mono text-xs text-background backdrop-blur-sm">
                      {chapter.time}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                    {chapter.title}
                  </h3>
                </button>
              ))}
            </div>
          </div>

          <RightPanel
            labels={labels}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        </div>
      </main>
    </div>
  );
}

function MobileMeetingUI({ labels }: { labels: MeetingShowcaseLabels }) {
  const [activeTab, setActiveTab] = useState<RightPanelTab>(TAB_TRANSCRIPTION);

  return (
    <div className="flex h-full flex-col overflow-hidden font-sans text-foreground">
      <header className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Sparkles className="h-4 w-4 fill-primary text-primary" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold leading-tight">
              {MEETING_META.title}
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              {MEETING_META.datetime}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
          aria-label="More options"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <VideoPlayer />
      </div>

      <div className="flex max-h-[55%] min-h-[12rem] shrink-0 flex-col border-t border-border">
        <div className="flex items-center overflow-x-auto border-b border-border px-2 pt-2">
          {(
            [
              [TAB_TRANSCRIPTION, labels.transcription],
              [TAB_MINUTES, labels.minutes],
              [TAB_SETTINGS, labels.settings],
              [TAB_AI, labels.ai],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                activeTab === id
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <div className="absolute left-0 right-0 top-0 z-10 border-b border-chart-4/20 bg-accent/40 px-3 py-1.5 text-[10px] text-primary">
            {labels.serviceNotice}
          </div>
          <div className="h-full overflow-hidden pt-8">
            {activeTab === TAB_TRANSCRIPTION && (
              <TranscriptContent labels={labels} />
            )}
            {activeTab === TAB_MINUTES && <MinutesContent labels={labels} />}
            {activeTab === TAB_SETTINGS && <SettingsContent labels={labels} />}
            {activeTab === TAB_AI && <AiContent labels={labels} />}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MeetingShowcaseUI({ labels }: MeetingShowcaseUIProps) {
  return (
    <>
      <div className="block h-full md:hidden">
        <MobileMeetingUI labels={labels} />
      </div>
      <div className="hidden h-full md:block">
        <DesktopMeetingUI labels={labels} />
      </div>
    </>
  );
}
