"use client";

import { LegalPage } from "@/components/pages/LegalPage";
import { useDictionary } from "@/i18n/dictionary-context";

export default function CreditsPage() {
  const { dict } = useDictionary();
  return (
    <LegalPage
      title={dict.footer.credits}
      body="Credits and attribution policy for AI-generated assets, third-party fonts, and collaborator contributions."
    />
  );
}
