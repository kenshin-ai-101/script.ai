"use client";

import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import { isLaperApiEnabled } from "@/lib/laper-api";
import {
  getCreditBalance,
  getReferralInfo,
  listCreditLedger,
  listReferrals,
  redeemInviteCode,
} from "@/lib/laper-api/user";
import type { SettingsTab } from "@/lib/modals/dl";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type SettingsModalProps = {
  initialTab: SettingsTab;
  onClose: () => void;
};

const TABS: SettingsTab[] = ["account", "gift", "referrals", "credits"];

export function SettingsModal({ initialTab, onClose }: SettingsModalProps) {
  const { dict } = useDictionary();
  const m = dict.app.modals.settings;
  const e = dict.app.earn;
  const shell = dict.app.shell;
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [email, setEmail] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [referralUrl, setReferralUrl] = useState("");
  const [referrals, setReferrals] = useState<
    Awaited<ReturnType<typeof listReferrals>>["items"]
  >([]);
  const [ledger, setLedger] = useState<
    Awaited<ReturnType<typeof listCreditLedger>>["items"]
  >([]);
  const [redeemCode, setRedeemCode] = useState("");
  const [redeemMsg, setRedeemMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isLaperApiEnabled()) return;
    setLoading(true);
    setError(null);
    try {
      const [bal, ref, refList, led] = await Promise.all([
        getCreditBalance(),
        getReferralInfo(),
        listReferrals().catch(() => ({ items: [], total: 0 })),
        listCreditLedger().catch(() => ({ items: [], total: 0 })),
      ]);
      setBalance(bal.balance);
      setReferralUrl(ref.referral_url ?? "");
      setReferrals(refList.items);
      setLedger(led.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : e.loadError);
    } finally {
      setLoading(false);
    }
  }, [e.loadError]);

  useEffect(() => {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data }) => {
        setEmail(data.user?.email ?? null);
      });
    }
    if (isLaperApiEnabled()) void refresh();
  }, [refresh]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const copyReferral = () => {
    if (!referralUrl) return;
    void navigator.clipboard.writeText(referralUrl);
  };

  const onRedeem = async () => {
    if (!redeemCode.trim()) return;
    setRedeemMsg(null);
    try {
      await redeemInviteCode(redeemCode.trim());
      setRedeemMsg(e.codeApplied);
      setRedeemCode("");
      void refresh();
    } catch (err) {
      setRedeemMsg(err instanceof Error ? err.message : e.loadError);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={dict.app.modals.close}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal
        className="relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-background shadow-xl"
      >
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-semibold">{m.title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex border-b border-border px-2">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-2.5 text-sm transition-colors ${
                tab === id
                  ? "border-b-2 border-primary font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {m.tabs[id]}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!isLaperApiEnabled() && tab !== "account" && (
            <p className="text-sm text-muted-foreground">{e.apiRequired}</p>
          )}

          {tab === "account" && (
            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground">{email ?? shell.userFallback}</p>
              <p className="text-xs text-muted-foreground">{shell.earnDescription}</p>
            </div>
          )}

          {tab === "gift" && isLaperApiEnabled() && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{shell.creditsInviteHint}</p>
              <section className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {e.redeemTitle}
                </p>
                <div className="mt-2 flex gap-2">
                  <input
                    value={redeemCode}
                    onChange={(ev) => setRedeemCode(ev.target.value)}
                    placeholder={e.redeemPlaceholder}
                    className="min-w-0 flex-1 rounded-lg border border-border px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => void onRedeem()}
                    className="shrink-0 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                  >
                    {e.redeem}
                  </button>
                </div>
                {redeemMsg && (
                  <p className="mt-2 text-xs text-primary">{redeemMsg}</p>
                )}
              </section>
            </div>
          )}

          {tab === "referrals" && isLaperApiEnabled() && (
            <div className="space-y-4">
              <section className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {e.referralTitle}
                </p>
                <div className="mt-2 flex gap-2">
                  <input
                    readOnly
                    value={referralUrl}
                    className="min-w-0 flex-1 rounded-lg border border-border px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={copyReferral}
                    className="shrink-0 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
                  >
                    {e.copyLink}
                  </button>
                </div>
              </section>
              <section>
                <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                  {e.referralsTitle}
                </p>
                {loading ? (
                  <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
                ) : referrals.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{e.referralsEmpty}</p>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border">
                    {referrals.map((row) => (
                      <li
                        key={row.id}
                        className="flex justify-between px-3 py-2 text-sm"
                      >
                        <span>
                          {row.display_name ??
                            row.email_masked ??
                            e.anonymous}
                        </span>
                        {row.created_at && (
                          <span className="text-xs text-muted-foreground">
                            {new Date(row.created_at).toLocaleDateString()}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {tab === "credits" && isLaperApiEnabled() && (
            <div className="space-y-4">
              <section className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {e.balanceTitle}
                </p>
                <p className="mt-1 font-screenplay text-3xl">
                  {balance?.toLocaleString() ?? "—"}
                  <span className="ml-2 text-sm font-sans text-muted-foreground">
                    {e.creditsUnit}
                  </span>
                </p>
              </section>
              {ledger.length > 0 && (
                <ul className="divide-y divide-border rounded-lg border border-border text-sm">
                  {ledger.map((item) => (
                    <li
                      key={item.id}
                      className="flex justify-between px-3 py-2"
                    >
                      <span>{item.reason ?? "—"}</span>
                      <span className="tabular-nums">{item.amount}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {error && (
            <p className="mt-3 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
