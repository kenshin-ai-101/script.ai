"use client";

import { LegalPage } from "@/components/pages/LegalPage";
import { useDictionary } from "@/i18n/dictionary-context";

export default function TermsPage() {
  const { dict } = useDictionary();
  return (
    <LegalPage
      title={dict.hero.terms}
      body="This is a local clone for development. Terms of Service content mirrors laper.ai structure — connect Supabase and deploy for production legal copy."
    />
  );
}
