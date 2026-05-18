import { notFound } from "next/navigation";
import { ContentArticlePage } from "@/components/pages/ContentArticlePage";
import { getChangelogBySlug } from "@/lib/changelog";
import { getDictionary } from "@/i18n/get-dictionary";
import type { Locale } from "@/i18n/config";
import { localePath } from "@/lib/paths";

type PageProps = {
  params: Promise<{ locale: Locale; slug: string }>;
};

export default async function Page({ params }: PageProps) {
  const { locale, slug } = await params;
  const entry = getChangelogBySlug(slug);
  if (!entry) notFound();

  const dict = await getDictionary(locale);

  return (
    <ContentArticlePage
      title={entry.title}
      meta={`v${entry.version} · ${entry.date} · ${entry.category}`}
      description={entry.description}
      body={entry.body}
      backHref={localePath(locale, "changelog")}
      backLabel={dict.changelog.title}
    />
  );
}
