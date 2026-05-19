import { redirect } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LocaleLoginRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) redirect("/login");

  const resolved = await searchParams;
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(resolved)) {
    if (typeof value === "string") {
      query.set(key, value);
    }
  }

  if (!query.has("next")) {
    query.set("next", `/${locale as Locale}/app`);
  }

  query.set("locale", locale);

  const suffix = query.toString();
  redirect(`/login?${suffix}`);
}
