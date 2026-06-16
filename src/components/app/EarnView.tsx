"use client";

import { ReferralsPanel } from "@/components/app/ReferralsPanel";
import { MainPageLayout } from "@/components/app/MainPageLayout";
import { useHydrated } from "@/hooks/use-hydrated";
import { useDictionary } from "@/i18n/dictionary-context";

export function EarnView() {
  const { dict } = useDictionary();
  const title = dict.referrals.title;
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <MainPageLayout title={title}>
        <p className="text-sm text-muted-foreground">{dict.app.list.loading}</p>
      </MainPageLayout>
    );
  }

  return (
    <MainPageLayout title={title}>
      <ReferralsPanel />
    </MainPageLayout>
  );
}
