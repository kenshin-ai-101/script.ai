import { redirect } from "next/navigation";

import { isLocale, type Locale } from "@/i18n/config";
import { localePath } from "@/lib/paths";
import {
  projectScriptPath,
  resolveEpisodeIdFromPath,
} from "@/lib/project-routes";

type Props = {
  params: Promise<{ locale: string; id: string; episodeId: string }>;
};

/** Default episode route → script editor (matches laper.ai). */
export default async function ProjectEpisodeIndexPage({ params }: Props) {
  const { locale, id, episodeId } = await params;
  if (!isLocale(locale)) redirect("/");

  const resolvedEpisodeId = resolveEpisodeIdFromPath(episodeId);
  redirect(
    localePath(locale as Locale, projectScriptPath(id, resolvedEpisodeId)),
  );
}
