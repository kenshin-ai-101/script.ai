"use client";

import { LegalPage } from "@/components/pages/LegalPage";
import { useDictionary } from "@/i18n/dictionary-context";

export default function PrivacyPage() {
  const { dict } = useDictionary();
  return (
    <LegalPage
      title={dict.hero.privacy}
      body="Privacy policy placeholder for the Script clone. Configure Supabase auth and your production privacy policy before shipping."
    />
  );
}
