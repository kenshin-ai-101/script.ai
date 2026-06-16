"use client";

import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";

import { useDictionary } from "@/i18n/dictionary-context";
import {
  getCreditBalance,
  isLaperApiEnabled,
  listCreditLedger,
} from "@/lib/laper-api";

type CreditsModalProps = {
  onClose: () => void;
};

export function CreditsModal({ onClose }: CreditsModalProps) {
  const { dict } = useDictionary();
  const e = dict.app.earn;

  const [balance, setBalance] = useState<number | null>(null);
  const [ledger, setLedger] = useState<
    Awaited<ReturnType<typeof listCreditLedger>>["items"]
  >([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isLaperApiEnabled()) return;
    setError(null);
    try {
      const [bal, led] = await Promise.all([
        getCreditBalance(),
        listCreditLedger().catch(() => ({ items: [], total: 0 })),
      ]);
      setBalance(bal.balance);
      setLedger(led.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : e.loadError);
    }
  }, [e.loadError]);

  useEffect(() => {
    if (isLaperApiEnabled()) void refresh();
  }, [refresh]);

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
          <h2 className="text-lg font-semibold">{e.balanceTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!isLaperApiEnabled() ? (
            <p className="text-sm text-muted-foreground">{e.apiRequired}</p>
          ) : (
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
              {ledger.length > 0 ? (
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
              ) : null}
            </div>
          )}
          {error ? (
            <p className="mt-3 text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
