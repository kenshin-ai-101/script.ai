"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Copy, Star } from "lucide-react";

import { ReferralGrowthChart } from "@/components/app/referrals/ReferralGrowthChart";
import { ReferralsFaq } from "@/components/app/referrals/ReferralsFaq";
import {
  appHostLabel,
  appOrigin,
  chartRangeDays,
  CREDITS_PER_REFERRAL,
  filterInviteesByDays,
  formatRegisteredAt,
  REFERRAL_RANGES,
  type ReferralRangeKey,
} from "@/components/app/referrals/referrals-utils";
import { SidebarUserAvatar } from "@/components/app/sidebar/UpgradeUserSection";
import { useDictionary } from "@/i18n/dictionary-context";
import {
  getReferralInfo,
  isLaperApiEnabled,
  listInvitees,
  type InviteeRecord,
} from "@/lib/laper-api";
import { bindLaperApiSession } from "@/lib/projects";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type ReferralsPanelProps = {
  user?: User | null;
};

function PanelTabHeader({ label }: { label: string }) {
  return (
    <div className="inline-flex flex-col gap-0 pb-3 pt-4">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <span className="mt-2 h-0.5 w-full rounded-full bg-primary" />
    </div>
  );
}

function ReferralsTable({
  invitees,
  loading,
  locale,
}: {
  invitees: InviteeRecord[];
  loading: boolean;
  locale: "zh" | "en";
}) {
  const { dict } = useDictionary();
  const t = dict.referrals;

  if (loading) {
    return (
      <div className="px-4 py-10 text-center text-sm text-muted-foreground">
        {dict.app.list.loading}
      </div>
    );
  }

  if (invitees.length === 0) {
    return (
      <div className="px-4 py-10 text-center text-sm text-muted-foreground">
        {t.table.empty}
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-[1.5fr_1fr_1fr] gap-3 border-b border-border px-4 py-2">
        <span className="text-xs font-medium text-muted-foreground">
          {t.table.username}
        </span>
        <span className="text-xs font-medium text-muted-foreground">
          {t.table.registered}
        </span>
        <span className="text-xs font-medium text-muted-foreground">
          {t.table.source}
        </span>
      </div>
      {invitees.map((row, index) => (
        <div
          key={row.userId}
          className={`grid grid-cols-[1.5fr_1fr_1fr] items-center gap-3 px-4 py-3 ${index % 2 === 1 ? "bg-muted/30" : ""}`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <SidebarUserAvatar
              user={null}
              nickname={row.nickname}
              email={row.email}
              size={24}
            />
            <span className="truncate text-sm font-medium text-foreground">
              {row.nickname ||
                row.email?.split("@")[0] ||
                row.userId.slice(0, 8)}
            </span>
          </div>
          <span className="text-sm tabular-nums text-muted-foreground">
            {row.invitedAt
              ? formatRegisteredAt(row.invitedAt, locale)
              : "—"}
          </span>
          <span className="truncate text-sm text-muted-foreground">
            {t.table.sourceLink}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ReferralsPanel({ user: userProp }: ReferralsPanelProps = {}) {
  const { dict, locale } = useDictionary();
  const t = dict.referrals;
  const uiLocale = locale.startsWith("zh") ? "zh" : "en";

  const [user, setUser] = useState<User | null>(userProp ?? null);
  const [inviteCode, setInviteCode] = useState("");
  const [invitees, setInvitees] = useState<InviteeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [range, setRange] = useState<ReferralRangeKey>("7d");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userProp !== undefined) {
      setUser(userProp);
      return;
    }
    if (!isSupabaseConfigured()) return;
    void createClient()
      .auth.getUser()
      .then(({ data }) => setUser(data.user ?? null))
      .catch(() => setUser(null));
  }, [userProp]);

  const refresh = useCallback(async () => {
    if (!isLaperApiEnabled()) return;
    setLoading(true);
    setError(null);
    try {
      await bindLaperApiSession();
      const [info, rows] = await Promise.all([
        getReferralInfo(),
        listInvitees().catch(() => [] as InviteeRecord[]),
      ]);
      setInviteCode(info.invite_code ?? info.referral_code ?? "");
      setInvitees(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.copyFailed);
    } finally {
      setLoading(false);
    }
  }, [t.copyFailed]);

  useEffect(() => {
    if (isLaperApiEnabled()) void refresh();
  }, [refresh]);

  const rangeDays = useMemo(() => {
    const match = REFERRAL_RANGES.find((item) => item.key === range);
    return match?.days ?? null;
  }, [range]);

  const filteredInvitees = useMemo(
    () => filterInviteesByDays(invitees, rangeDays),
    [invitees, rangeDays],
  );

  const weekActive = useMemo(
    () => filterInviteesByDays(invitees, 7).length,
    [invitees],
  );

  const acquiredCredits = invitees.length * CREDITS_PER_REFERRAL;
  const chartDays = chartRangeDays(range);

  const copyUrl = inviteCode
    ? `${appOrigin()}?invite_code=${inviteCode}`
    : "";

  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const displayName =
    (typeof meta?.nickname === "string" && meta.nickname) ||
    user?.email?.split("@")[0] ||
    "—";

  const onCopy = async () => {
    if (!copyUrl) return;
    try {
      await navigator.clipboard.writeText(copyUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(t.copyFailed);
    }
  };

  if (!isLaperApiEnabled()) {
    return (
      <p className="text-sm text-muted-foreground">{t.apiRequired}</p>
    );
  }

  return (
    <div className="flex h-full max-h-[88vh] flex-col gap-5 overflow-hidden">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-semibold leading-tight text-foreground">
            {t.title}
          </h1>
          <Star className="h-6 w-6 fill-warning text-warning" />
          <span className="inline-flex items-center rounded-full bg-warning/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-warning">
            {t.boosted}
          </span>
        </div>
        <p className="text-sm leading-5 text-muted-foreground">
          {t.subtitle.prefix}{" "}
          <span className="font-semibold text-foreground">
            {t.subtitle.primary}
          </span>
          {t.subtitle.middle}{" "}
          <span className="font-semibold text-foreground">
            {t.subtitle.secondary}
          </span>
          {t.subtitle.middle2}{" "}
          <span className="font-semibold text-foreground">
            {t.subtitle.tertiary}
          </span>
          {t.subtitle.suffix}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <SidebarUserAvatar user={user} nickname={displayName} size={40} />
          <span className="truncate text-lg font-medium text-foreground">
            {displayName}
          </span>
          <button
            type="button"
            onClick={() => void onCopy()}
            className="flex max-w-md items-center gap-2.5 rounded-full border border-border bg-background px-3 py-1.5 shadow-sm transition-colors hover:bg-accent/50"
            aria-label={t.copyLink}
          >
            <span className="truncate text-sm font-medium">
              <span className="text-muted-foreground">
                {appHostLabel()}/?r=
              </span>
              <span className="text-foreground">{inviteCode || "—"}</span>
            </span>
            <Copy
              className={`h-3.5 w-3.5 shrink-0 ${copied ? "text-primary" : "text-muted-foreground opacity-70"}`}
            />
          </button>
          {copied ? (
            <span className="text-xs text-primary">{t.linkCopied}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          {REFERRAL_RANGES.map((item) => {
            const active = range === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setRange(item.key)}
                className={[
                  "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-foreground text-background"
                    : "bg-muted text-foreground hover:bg-accent",
                ].join(" ")}
              >
                {t.range[item.key]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-4">
        <div className="overflow-hidden rounded-2xl border border-border">
          <div className="grid grid-cols-3 divide-x divide-border">
            <div className="flex flex-col gap-1 px-5 py-6">
              <span className="text-sm font-medium text-muted-foreground">
                {t.stats.signUps}
              </span>
              <span className="text-[28px] font-medium leading-7 tabular-nums text-foreground">
                {filteredInvitees.length}
              </span>
            </div>
            <div className="flex flex-col gap-1 px-5 py-6">
              <span className="text-sm font-medium text-muted-foreground">
                {t.stats.weekActive}
              </span>
              <span className="text-[28px] font-medium leading-7 tabular-nums text-foreground">
                {weekActive}
              </span>
            </div>
            <div className="flex flex-col gap-1 px-5 py-6">
              <span className="text-sm font-medium text-muted-foreground">
                {t.stats.acquiredCredits}
              </span>
              <span className="text-[28px] font-medium leading-7 tabular-nums text-foreground">
                {acquiredCredits}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-background px-4 pb-4 pt-2">
          <div className="flex items-center justify-between pb-1 pt-2">
            <span className="text-sm font-medium text-muted-foreground">
              {t.chart.title}
            </span>
          </div>
          <ReferralGrowthChart
            invitees={invitees}
            rangeDays={chartDays}
            locale={uiLocale}
          />
          <div className="text-right">
            <span className="text-[10px] text-muted-foreground">
              {t.chart.updateNote}
            </span>
          </div>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border">
          <div className="shrink-0 border-b border-border px-4">
            <PanelTabHeader label={t.tabs.referrals} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ReferralsTable
              invitees={invitees}
              loading={loading}
              locale={uiLocale}
            />
          </div>
        </div>
        <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border">
          <div className="shrink-0 border-b border-border px-4">
            <PanelTabHeader label={t.tabs.faq} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ReferralsFaq />
          </div>
        </div>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
