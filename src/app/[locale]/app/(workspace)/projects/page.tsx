import { redirect } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { localePath } from "@/lib/paths";

export default async function ProjectsRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ create?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) redirect("/");

  const { create } = await searchParams;
  const target =
    create === "1" ? "app/all_projects?create=1" : "app/all_projects";

  redirect(localePath(locale as Locale, target));
}
