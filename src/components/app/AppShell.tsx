"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { motion } from "framer-motion";
import {
  Clock,
  FolderKanban,
  Notebook,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Trash2,
} from "lucide-react";
import { AppUserFooter } from "@/components/app/AppUserFooter";
import { CreateProjectOverlayProvider } from "@/components/app/project/create-project-overlay-context";
import { ModalHost } from "@/components/modals/ModalHost";
import { useAppHash } from "@/hooks/use-app-hash";
import { useDictionary } from "@/i18n/dictionary-context";
import { useLaperSession } from "@/hooks/use-laper-session";
import { warnStorageMisconfiguration } from "@/lib/app-storage/guard";
import { beginCreateProject } from "@/lib/modals/create-project-flow";
import { localePath } from "@/lib/paths";
import { pathAfterCreateProject } from "@/lib/navigate-after-create-project";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const SIDEBAR_EXPANDED = 240;
const SIDEBAR_COLLAPSED = 72;

const NAV_ITEMS = [
  {
    id: "new",
    segment: "app/new",
    icon: Plus,
    i18n: "newProject" as const,
  },
  { id: "recents", segment: "app/recents", icon: Clock, i18n: "recents" as const },
  {
    id: "community",
    segment: "app/community",
    icon: Notebook,
    i18n: "community" as const,
  },
  {
    id: "projects",
    segment: "app/all_projects",
    icon: FolderKanban,
    i18n: "projects" as const,
  },
  { id: "trash", segment: "app/trash", icon: Trash2, i18n: "trash" as const },
] as const;

function navLinkClass(active: boolean, expanded: boolean) {
  const base = expanded
    ? "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-base transition-colors"
    : "flex h-10 w-10 items-center justify-center rounded-lg transition-colors";
  if (active) {
    return `${base} bg-sidebar-accent text-foreground`;
  }
  return `${base} text-muted-foreground hover:bg-sidebar-accent/80 hover:text-foreground`;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { dict, locale } = useDictionary();
  const shell = dict.app.shell;
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [expanded, setExpanded] = useState(true);

  useLaperSession();
  useAppHash();

  useEffect(() => {
    warnStorageMisconfiguration();
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  const isProjectEditor = pathname.includes("/app/project/");

  const isActive = (segment: string, id: string) => {
    const href = localePath(locale, segment);
    if (pathname === href || pathname.startsWith(`${href}/`)) return true;
    if (id === "projects" && pathname.includes("/app/project/")) return true;
    return false;
  };

  const createLabel = expanded ? shell.createScript : shell.newProject;

  return (
    <CreateProjectOverlayProvider>
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-sidebar">
      <ModalHost />
      <div className="flex min-h-0 flex-1 flex-row overflow-hidden">
        {!isProjectEditor ? (
          <motion.aside
            className="z-20 flex h-screen shrink-0 flex-col overflow-hidden bg-sidebar"
            animate={{ width: expanded ? SIDEBAR_EXPANDED : SIDEBAR_COLLAPSED }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
          >
          <div
            className={
              expanded
                ? "flex h-14 items-center pl-[1.375rem] pr-3"
                : "relative flex h-14 items-center justify-center"
            }
          >
            <Link
              href={localePath(locale, "app/recents")}
              className={
                expanded
                  ? "cursor-pointer opacity-100 transition-opacity duration-200"
                  : "pointer-events-none absolute opacity-0"
              }
            >
              <Image
                src="https://laper.ai/logo_with_side_text_light.png"
                alt="Laper"
                width={88}
                height={20}
                className="h-5 w-auto"
                style={{ width: "auto", height: "auto" }}
                unoptimized
              />
            </Link>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className={
                expanded
                  ? "ml-auto flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-accent"
                  : "flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground opacity-100 transition-all hover:bg-accent"
              }
              aria-label={expanded ? shell.collapseSidebar : shell.expandSidebar}
            >
              {expanded ? (
                <PanelLeftClose className="h-[18px] w-[18px]" />
              ) : (
                <PanelLeftOpen className="h-[18px] w-[18px]" />
              )}
            </button>
          </div>

          <nav className="mt-1 flex flex-1 flex-col px-3">
            <div className="w-full space-y-1">
              {NAV_ITEMS.map(({ segment, icon: Icon, id, i18n }) => {
                const href = localePath(locale, segment);
                const active = isActive(segment, id);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={navLinkClass(active, expanded)}
                    title={!expanded ? shell[i18n] : undefined}
                  >
                    <Icon
                      className="h-4 w-4 shrink-0"
                      style={{
                        color: active
                          ? "var(--foreground)"
                          : "var(--muted-foreground)",
                      }}
                    />
                    {expanded && <span>{shell[i18n]}</span>}
                  </Link>
                );
              })}

              <div className={expanded ? "mt-2" : "mt-2 flex justify-center"}>
                <button
                  type="button"
                  onClick={() => {
                    void beginCreateProject((projectId) => {
                      router.push(
                        pathAfterCreateProject(locale, projectId, {
                          showCreateSuccessToast: true,
                        }),
                      );
                    });
                  }}
                  className={
                    expanded
                      ? "flex w-full flex-row items-center justify-start gap-2.5 overflow-hidden rounded-lg border border-dashed px-2.5 py-1.5 text-base text-muted-foreground transition-colors duration-200 hover:bg-accent"
                      : "flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-border/60 hover:bg-accent"
                  }
                  style={
                    expanded
                      ? { borderColor: "rgba(0, 0, 0, 0.15)" }
                      : undefined
                  }
                  title={createLabel}
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  {expanded && (
                    <span className="whitespace-nowrap">{createLabel}</span>
                  )}
                </button>
              </div>
            </div>

            <AppUserFooter user={user} expanded={expanded} />
          </nav>
          </motion.aside>
        ) : null}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {isProjectEditor ? (
            children
          ) : (
            <div className="min-h-0 flex-1 py-2 pr-2">
              <div className="h-full w-full overflow-hidden rounded-xl border border-border/50 bg-background">
                {children}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </CreateProjectOverlayProvider>
  );
}
