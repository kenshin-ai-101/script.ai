import { redirect } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { localePath } from "@/lib/paths";

export default async function ProjectsRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) redirect("/");

  redirect(localePath(locale as Locale, "app/all_projects"));
}
