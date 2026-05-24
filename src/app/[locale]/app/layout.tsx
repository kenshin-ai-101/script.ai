import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { isLocale } from "@/i18n/config";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const CURRENT_PATH_HEADER = "x-laper-current-path";

function resolveLoginNextPath(currentPath: string | null) {
  if (!currentPath?.startsWith("/app")) return "/app/recents";
  return currentPath;
}

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) redirect("/");

  if (!isSupabaseConfigured()) {
    return children;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const next = resolveLoginNextPath(
      (await headers()).get(CURRENT_PATH_HEADER),
    );
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  return children;
}
