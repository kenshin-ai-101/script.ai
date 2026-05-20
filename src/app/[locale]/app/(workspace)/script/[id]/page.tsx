import { redirect } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { localePath } from "@/lib/paths";

export default async function ScriptRedirectPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) redirect("/");

  redirect(localePath(locale as Locale, `app/project/${id}`));
}
