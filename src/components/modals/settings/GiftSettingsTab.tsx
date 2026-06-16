"use client";

import { Copy, Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useDictionary } from "@/i18n/dictionary-context";
import { ASSETS } from "@/lib/constants";
import {
  isLaperApiEnabled,
  listGiftCardPurchases,
  purchaseGiftCard,
  type GiftCardPurchase,
} from "@/lib/laper-api";

import { GiftCardVisual } from "./GiftCardVisual";
import { SettingsRow } from "./SettingsRow";
import { SettingsSectionCard } from "./SettingsSectionCard";

const GIFT_CARD_IMAGES = {
  "master-6m": ASSETS.giftCardMaster6m,
  "master-1y": ASSETS.giftCardMaster1y,
} as const;

type GiftCardOption = {
  id: keyof typeof GIFT_CARD_IMAGES;
  type: 1 | 2;
  title: string;
  price: number;
  imageSrc: string;
};

export function GiftSettingsTab() {
  const { dict } = useDictionary();
  const g = dict.app.modals.settings.gift;

  const [purchasing, setPurchasing] = useState(false);
  const [history, setHistory] = useState<GiftCardPurchase[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const cards = useMemo<GiftCardOption[]>(
    () => [
      {
        id: "master-6m",
        type: 1,
        title: `Master · ${g.duration.sixMonths}`,
        price: 600,
        imageSrc: GIFT_CARD_IMAGES["master-6m"],
      },
      {
        id: "master-1y",
        type: 2,
        title: `Master · ${g.duration.oneYear}`,
        price: 960,
        imageSrc: GIFT_CARD_IMAGES["master-1y"],
      },
    ],
    [g.duration.oneYear, g.duration.sixMonths],
  );

  const loadHistory = useCallback(async () => {
    if (!isLaperApiEnabled()) {
      setHistory([]);
      setLoadingHistory(false);
      return;
    }
    setLoadingHistory(true);
    try {
      const items = await listGiftCardPurchases();
      setHistory(items);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("giftCard") === "true" || params.get("success") === "true") {
      void loadHistory();
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [loadHistory]);

  const onPurchase = async (card: GiftCardOption) => {
    setPurchasing(true);
    try {
      await purchaseGiftCard(card.type);
    } catch {
      /* production swallows checkout errors */
    } finally {
      setPurchasing(false);
    }
  };

  const onCopyCode = async (code: string) => {
    setCopyFeedback(null);
    try {
      await navigator.clipboard.writeText(code);
      setCopyFeedback(g.purchaseHistory.copySuccess);
    } catch {
      setCopyFeedback(g.purchaseHistory.copyFailed);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <SettingsSectionCard title={g.cardsTitle} description={g.description}>
        <div className="flex flex-wrap justify-center gap-8 bg-transparent px-6 py-8">
          {cards.map((card) => (
            <GiftCardVisual
              key={card.id}
              title={card.title}
              price={card.price}
              imageSrc={card.imageSrc}
              disabled={purchasing}
              ariaLabel={card.title}
              onClick={() => void onPurchase(card)}
            />
          ))}
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        title={g.howItWorks.title}
        description={g.howItWorksDesc}
      >
        <div className="px-6 py-4">
          <ol className="space-y-1.5 text-xs text-muted-foreground">
            <li>1. {g.howItWorks.step1}</li>
            <li>2. {g.howItWorks.step2}</li>
            <li>3. {g.howItWorks.step3}</li>
          </ol>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        title={g.purchaseHistory.title}
        description={g.purchaseHistoryDesc}
      >
        {loadingHistory ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : history.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-muted-foreground">
              {g.purchaseHistory.empty}
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            {history.map((item, index) => {
              const status = item.used
                ? {
                    text: g.purchaseHistory.statusUsed,
                    className: "bg-muted text-muted-foreground",
                  }
                : {
                    text: g.purchaseHistory.statusUnused,
                    className: "bg-primary/10 text-primary",
                  };
              const date = item.created_at?.split("T")[0] ?? "";
              const hint = [
                item.amount != null ? `$${item.amount}` : null,
                date || null,
                item.beneficiary_email ?? null,
              ]
                .filter(Boolean)
                .join(" • ");

              return (
                <SettingsRow
                  key={item.id}
                  label={item.coupon_label ?? g.memberFor}
                  hint={hint}
                  showBorder={index < history.length - 1}
                >
                  <div className="flex items-center gap-2">
                    <code className="rounded bg-accent px-2 py-1 font-mono text-sm text-foreground">
                      {item.code}
                    </code>
                    <button
                      type="button"
                      onClick={() => void onCopyCode(item.code)}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted"
                      title={g.purchaseHistory.copyCode}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <span
                      className={`ml-2 rounded px-2 py-0.5 text-xs font-medium ${status.className}`}
                    >
                      {status.text}
                    </span>
                  </div>
                </SettingsRow>
              );
            })}
          </div>
        )}
        {copyFeedback ? (
          <p className="px-6 pb-4 text-xs text-primary">{copyFeedback}</p>
        ) : null}
      </SettingsSectionCard>
    </div>
  );
}
