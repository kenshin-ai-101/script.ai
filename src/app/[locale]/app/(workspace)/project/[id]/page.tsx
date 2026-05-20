import { redirect } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { localePath } from "@/lib/paths";
import { projectScriptPath } from "@/lib/project-routes";

export default async function ProjectRedirectPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) redirect("/");

  redirect(localePath(locale as Locale, projectScriptPath(id)));
}
