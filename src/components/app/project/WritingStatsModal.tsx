"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { User } from "@supabase/supabase-js";
import {
  CalendarCheck,
  Clock,
  Flame,
  Gauge,
  Sparkles,
  Type,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { ProjectPanelCard } from "@/components/app/project/ProjectPanelCard";
import { useDictionary } from "@/i18n/dictionary-context";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  HEATMAP_COLORS,
  buildHeatmapData,
  buildSevenDayData,
  buildWritingStatsSummary,
  getTodayStats,
  heatmapColor,
  type HeatmapDay,
  type SevenDayPoint,
  type WritingStatsSummary,
} from "@/lib/writing-daily-stats";

type WritingStatsModalProps = {
  open: boolean;
  onClose: () => void;
  currentWordCount?: number;
};

function formatCount(template: string, count: number | string): string {
  return template.replace("{count}", String(count));
}

function UserAvatar({ label, size = 40 }: { label: string; size?: number }) {
  const initial = label.slice(0, 2).toUpperCase();
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground"
      style={{ width: size, height: size }}
    >
      {initial}
    </span>
  );
}

function StatsCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={[
        "rounded-xl border border-border bg-background p-4 shadow-sm",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}

function UserHeader({
  nickname,
  todayLabel,
}: {
  nickname: string;
  todayLabel: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3" data-user-header>
      <UserAvatar label={nickname} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{nickname}</p>
        <p className="text-xs text-muted-foreground">{todayLabel}</p>
      </div>
    </div>
  );
}

function SevenDayChart({
  data,
  title,
}: {
  data: SevenDayPoint[];
  title: string;
}) {
  const maxWords = Math.max(...data.map((point) => point.words), 1);

  return (
    <StatsCard>
      <p className="mb-4 text-xs uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      <div className="flex h-20 items-end justify-between gap-2">
        {data.map((point, index) => {
          const height = maxWords > 0 ? (point.words / maxWords) * 100 : 0;
          const isToday = index === data.length - 1;
          return (
            <div key={point.date} className="flex flex-1 flex-col items-center">
              <div
                className="flex w-full justify-center"
                style={{ height: "60px" }}
              >
                <div
                  className="w-full max-w-5 rounded-t-sm transition-[height,background-color]"
                  style={{
                    height: `${Math.max(height, 6)}%`,
                    backgroundColor: isToday ? "#1a1a1a" : "#e0e0e0",
                  }}
                />
              </div>
              <span
                className={[
                  "mt-2 text-xs",
                  isToday
                    ? "font-medium text-foreground"
                    : "text-muted-foreground",
                ].join(" ")}
              >
                {point.label}
              </span>
            </div>
          );
        })}
      </div>
    </StatsCard>
  );
}

function ActivityHeatmap({
  data,
  title,
  activeDaysCount,
  lessLabel,
  moreLabel,
}: {
  data: HeatmapDay[];
  title: string;
  activeDaysCount: string;
  lessLabel: string;
  moreLabel: string;
}) {
  const weeks = useMemo(() => {
    const rows: HeatmapDay[][] = [];
    for (let i = 0; i < data.length; i += 7) {
      rows.push(data.slice(i, i + 7));
    }
    return rows;
  }, [data]);

  const maxWords = useMemo(
    () => Math.max(...data.map((day) => day.words), 1),
    [data],
  );

  if (data.length === 0) return null;

  return (
    <StatsCard className="mt-3">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
        <p className="text-xs text-muted-foreground">{activeDaysCount}</p>
      </div>
      <div className="flex gap-0.5">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="flex flex-col gap-0.5">
            {week.map((day, dayIndex) => (
              <div
                key={`${weekIndex}-${dayIndex}`}
                className="h-2.5 w-2.5 rounded-sm transition-colors"
                style={{ backgroundColor: heatmapColor(day.words, maxWords) }}
                title={day.date ? `${day.date}: ${day.words}` : undefined}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1">
        <span className="mr-1 text-xs text-muted-foreground">{lessLabel}</span>
        {HEATMAP_COLORS.map((color) => (
          <div
            key={color}
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: color }}
          />
        ))}
        <span className="ml-1 text-xs text-muted-foreground">{moreLabel}</span>
      </div>
    </StatsCard>
  );
}

function StatRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
      <span className="font-number text-sm tabular-nums text-foreground">
        {value}
      </span>
    </div>
  );
}

function SummaryColumn({
  summary,
  today,
  currentWordCount,
  labels,
}: {
  summary: WritingStatsSummary;
  today: ReturnType<typeof getTodayStats>;
  currentWordCount?: number;
  labels: {
    statsTitle: string;
    total: string;
    streak: string;
    streakDays: string;
    active: string;
    activeDaysLabel: string;
    duration: string;
    durationMins: string;
    ai: string;
    speed: string;
    speedUnit: string;
  };
}) {
  return (
    <StatsCard className="h-full">
      <p className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">
        {labels.statsTitle}
      </p>
      <div className="divide-y divide-black/[0.04]">
        <StatRow
          icon={Type}
          label={labels.total}
          value={(currentWordCount ?? summary.totalWords).toLocaleString()}
        />
        <StatRow
          icon={Flame}
          label={labels.streak}
          value={formatCount(labels.streakDays, summary.currentStreak)}
        />
        <StatRow
          icon={CalendarCheck}
          label={labels.active}
          value={formatCount(labels.activeDaysLabel, summary.activeDays)}
        />
        <StatRow
          icon={Clock}
          label={labels.duration}
          value={formatCount(labels.durationMins, summary.totalDuration)}
        />
        <StatRow
          icon={Sparkles}
          label={labels.ai}
          value={summary.totalAICompletions || 0}
        />
        <StatRow
          icon={Gauge}
          label={labels.speed}
          value={formatCount(labels.speedUnit, today.avgWpm || 0)}
        />
      </div>
    </StatsCard>
  );
}

/** Production writing progress panel (`ae` in ClassicProject/Script). */
export function WritingStatsModal({
  open,
  onClose,
  currentWordCount,
}: WritingStatsModalProps) {
  const { dict, locale } = useDictionary();
  const s = dict.app.project.stats;
  const closeLabel = dict.app.modals.close;
  const [nickname, setNickname] = useState("Writer");
  const [statsVersion, setStatsVersion] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !isSupabaseConfigured()) return;
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      const user = data.user as User | null;
      const name =
        (user?.user_metadata?.full_name as string | undefined) ||
        (user?.user_metadata?.nickname as string | undefined) ||
        user?.email?.split("@")[0];
      if (name) setNickname(name);
    });
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const refresh = () => setStatsVersion((value) => value + 1);
    window.addEventListener("storage", refresh);
    window.addEventListener("laper:daily-stats", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("laper:daily-stats", refresh);
    };
  }, [open]);

  const localeTag = locale === "zh" ? "zh-CN" : locale;
  const sevenDayData = useMemo(
    () => buildSevenDayData(localeTag),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh when modal opens
    [localeTag, statsVersion, open],
  );
  const heatmapData = useMemo(
    () => buildHeatmapData(84),
    [statsVersion, open],
  );
  const summary = useMemo(
    () => buildWritingStatsSummary(),
    [statsVersion, open],
  );
  const today = useMemo(() => getTodayStats(), [statsVersion, open]);

  const activeHeatmapDays = heatmapData.filter((day) => day.words > 0).length;

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={closeLabel}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="writing-stats-title"
        className="relative z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <ProjectPanelCard
          className="relative flex max-h-[90vh] flex-col"
          style={{ width: "900px", maxWidth: "90vw", height: "600px" }}
        >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={closeLabel}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex-shrink-0 px-6 pb-0 pt-6">
          <h2
            id="writing-stats-title"
            className="m-0 text-2xl font-normal text-foreground"
          >
            {s.modalTitle}
          </h2>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
          <div className="p-3">
            <UserHeader
              nickname={nickname}
              todayLabel={formatCount(s.todayLabel, today.words.toLocaleString())}
            />

            <div className="flex gap-6">
              <div className="min-w-0 flex-1" data-left-column>
                <SevenDayChart data={sevenDayData} title={s.sevenDays} />
                {heatmapData.length > 0 ? (
                  <ActivityHeatmap
                    data={heatmapData}
                    title={s.activity}
                    activeDaysCount={formatCount(
                      s.activeDaysCount,
                      activeHeatmapDays,
                    )}
                    lessLabel={s.less}
                    moreLabel={s.more}
                  />
                ) : null}
              </div>

              <div className="w-52 flex-shrink-0" data-right-column>
                <SummaryColumn
                  summary={summary}
                  today={today}
                  currentWordCount={currentWordCount}
                  labels={{
                    statsTitle: s.statsTitle,
                    total: s.total,
                    streak: s.streak,
                    streakDays: s.streakDays,
                    active: s.active,
                    activeDaysLabel: s.activeDaysLabel,
                    duration: s.duration,
                    durationMins: s.durationMins,
                    ai: s.ai,
                    speed: s.speed,
                    speedUnit: s.speedUnit,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
        </ProjectPanelCard>
      </div>
    </div>,
    document.body,
  );
}
