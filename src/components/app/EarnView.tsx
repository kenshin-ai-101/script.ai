"use client";

import { useCallback, useEffect, useState } from "react";
import { MainPageLayout } from "@/components/app/MainPageLayout";
import { useHydrated } from "@/hooks/use-hydrated";
import { openSettingsHash } from "@/hooks/use-app-hash";
import { useDictionary } from "@/i18n/dictionary-context";
import { isLaperApiEnabled } from "@/lib/laper-api";
import { getCreditBalance, getReferralInfo } from "@/lib/laper-api/user";
import { bindLaperApiSession } from "@/lib/projects";

export function EarnView() {
  const { dict } = useDictionary();
  const e = dict.app.earn;
  const hydrated = useHydrated();
  const apiEnabled = isLaperApiEnabled();
  const [balance, setBalance] = useState<number | null>(null);
  const [referralUrl, setReferralUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "ok" | "fail">("idle");

  const refresh = useCallback(async () => {
    if (!isLaperApiEnabled()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await bindLaperApiSession();
      const [bal, ref] = await Promise.all([
        getCreditBalance(),
        getReferralInfo(),
      ]);
      setBalance(typeof bal.balance === "number" ? bal.balance : 0);
      setReferralUrl(ref.referral_url ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : e.loadError);
    } finally {
      setLoading(false);
    }
  }, [e.loadError]);

  useEffect(() => {
    if (!hydrated) return;
    void refresh();
  }, [hydrated, refresh]);

  if (!hydrated) {
    return (
      <MainPageLayout title={dict.app.shell.earn}>
        <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
      </MainPageLayout>
    );
  }

  if (!apiEnabled) {
    return (
      <MainPageLayout title={dict.app.shell.earn}>
        <p className="text-sm text-muted-foreground">{e.apiRequired}</p>
      </MainPageLayout>
    );
  }

  return (
    <MainPageLayout title={dict.app.shell.earn}>
      <p className="mb-4 max-w-xl text-sm text-muted-foreground">
        {dict.app.shell.earnDescription}
      </p>
      <button
        type="button"
        onClick={() => openSettingsHash("referrals")}
        className="mb-6 text-sm font-medium text-primary hover:underline"
      >
        {e.referralsTitle}
      </button>
      {error && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
      ) : (
        <div className="grid max-w-lg gap-6">
          <section className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {e.balanceTitle}
            </p>
            <p className="mt-1 font-screenplay text-3xl text-foreground">
              {balance?.toLocaleString() ?? "—"}
              <span className="ml-2 text-sm font-sans text-muted-foreground">
                {e.creditsUnit}
              </span>
            </p>
          </section>
          <section className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {e.referralTitle}
            </p>
            <div className="mt-2 flex gap-2">
              <input
                readOnly
                value={referralUrl}
                className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  if (!referralUrl) return;
                  void navigator.clipboard.writeText(referralUrl).then(
                    () => {
                      setCopyState("ok");
                      window.setTimeout(() => setCopyState("idle"), 2000);
                    },
                    () => setCopyState("fail"),
                  );
                }}
                className="shrink-0 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                {e.copyLink}
              </button>
            </div>
            {copyState === "ok" && (
              <p className="mt-2 text-xs text-primary">{e.linkCopied}</p>
            )}
            {copyState === "fail" && (
              <p className="mt-2 text-xs text-destructive">{e.copyFailed}</p>
            )}
          </section>
        </div>
      )}
    </MainPageLayout>
  );
}
