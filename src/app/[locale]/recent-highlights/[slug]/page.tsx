import { notFound } from "next/navigation";
import { ContentArticlePage } from "@/components/pages/ContentArticlePage";
import { getHighlightBySlug } from "@/lib/highlights";
import { getDictionary } from "@/i18n/get-dictionary";
import type { Locale } from "@/i18n/config";
import { localePath } from "@/lib/paths";

type PageProps = {
  params: Promise<{ locale: Locale; slug: string }>;
};

export default async function Page({ params }: PageProps) {
  const { locale, slug } = await params;
  const entry = getHighlightBySlug(slug);
  if (!entry) notFound();

  const dict = await getDictionary(locale);

  return (
    <ContentArticlePage
      title={entry.title}
      meta={`${entry.category} · ${entry.date}`}
      description={entry.description}
      body={entry.body}
      backHref={localePath(locale, "recent-highlights")}
      backLabel={dict.recentHighlights.title}
    />
  );
}
