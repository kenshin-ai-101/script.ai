"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import type { User } from "@supabase/supabase-js";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Loader2, Settings } from "lucide-react";
import { useRouter } from "next/navigation";

import { SidebarUserAvatar } from "@/components/app/sidebar/UpgradeUserSection";
import { Button } from "@/components/ui/Button";
import { localeOptions, locales, type Locale } from "@/i18n/config";
import { useDictionary } from "@/i18n/dictionary-context";
import { getCreditBalance, isLaperApiEnabled } from "@/lib/laper-api";
import { persistLocaleCookie } from "@/lib/locale-cookie";
import { localePath } from "@/lib/paths";
import { signOut } from "@/lib/auth";
import {
  openCommunityHash,
  openCreditsHash,
  openFeedbackHash,
  openSettingsHash,
} from "@/hooks/use-app-hash";
import { openSubscriptionUpgradeModal } from "@/lib/modals/create-project-flow";

const PANEL_WIDTH_PX = 256;
const VIEWPORT_MARGIN_PX = 8;
const ANCHOR_GAP_PX = 8;

type UserMenuPanelProps = {
  user: User | null;
  nickname: string;
  planLevel: string;
  planId: "junior" | "senior" | "master";
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
};

function useAnchoredPanelPosition(
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLDivElement | null>,
) {
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    transform: string;
  } | null>(null);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;

    const anchorRect = anchor.getBoundingClientRect();
    const panelHeight = panelRef.current?.offsetHeight ?? 380;
    const spaceAbove = anchorRect.top - VIEWPORT_MARGIN_PX;
    const spaceBelow =
      window.innerHeight - anchorRect.bottom - VIEWPORT_MARGIN_PX;
    const placeAbove =
      spaceAbove >= panelHeight + ANCHOR_GAP_PX || spaceAbove >= spaceBelow;

    let top: number;
    let transform: string;
    if (placeAbove) {
      top = anchorRect.top - ANCHOR_GAP_PX;
      transform = "translateY(-100%)";
    } else {
      top = anchorRect.bottom + ANCHOR_GAP_PX;
      transform = "none";
    }

    let left = anchorRect.left;
    if (left + PANEL_WIDTH_PX > window.innerWidth - VIEWPORT_MARGIN_PX) {
      left = window.innerWidth - PANEL_WIDTH_PX - VIEWPORT_MARGIN_PX;
    }
    left = Math.max(VIEWPORT_MARGIN_PX, left);

    setPosition({ top, left, transform });
  }, [anchorRef, panelRef]);

  useLayoutEffect(() => {
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [updatePosition]);

  return position;
}

function MenuCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`w-64 overflow-visible rounded-xl border border-border bg-card p-1.5 shadow-lg ${className}`}
    >
      {children}
    </div>
  );
}

function MenuRow({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-lg px-2 py-2 text-left transition-colors hover:bg-accent ${className}`}
    >
      {children}
    </button>
  );
}

function MenuDivider() {
  return <div className="my-1 h-px w-full bg-border" />;
}

function LanguageSubmenu({ onSelect }: { onSelect: () => void }) {
  const { locale } = useDictionary();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const current = localeOptions[locale];

  const switchLocale = (next: Locale) => {
    persistLocaleCookie(next);
    router.refresh();
    onSelect();
    setOpen(false);
  };

  return (
    <div
      className="relative z-50"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <div className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-2 transition-colors hover:bg-accent">
        <span className="truncate text-sm font-normal leading-normal text-foreground">
          {current.name}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-foreground" />
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-0 left-full z-[100] ml-2"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
          >
            <MenuCard className="min-w-40">
              {locales.map((code) => {
                const option = localeOptions[code];
                const active = code === locale;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => switchLocale(code)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm leading-normal transition-colors hover:bg-accent ${
                      active
                        ? "font-semibold text-chart-4"
                        : "font-normal text-foreground"
                    }`}
                  >
                    <span className="text-base leading-none" aria-hidden>
                      {option.flag}
                    </span>
                    <span className="truncate">{option.name}</span>
                  </button>
                );
              })}
            </MenuCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function UserMenuPanel({
  user,
  nickname,
  planLevel,
  planId,
  onClose,
  anchorRef,
}: UserMenuPanelProps) {
  const { dict, locale } = useDictionary();
  const um = dict.app.userMenu;
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const position = useAnchoredPanelPosition(anchorRef, panelRef);
  const [credits, setCredits] = useState<number | null>(null);

  useEffect(() => {
    if (!isLaperApiEnabled()) return;
    let cancelled = false;
    void (async () => {
      try {
        const { balance } = await getCreditBalance();
        if (!cancelled) setCredits(balance);
      } catch {
        if (!cancelled) setCredits(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const displayName = useMemo(() => {
    return nickname || user?.email?.split("@")[0] || um.personalAccount;
  }, [nickname, um.personalAccount, user?.email]);

  const openSettings = useCallback(() => {
    onClose();
    openSettingsHash("profile");
  }, [onClose]);

  const openCredits = useCallback(() => {
    onClose();
    openCreditsHash();
  }, [onClose]);

  const openUpgrade = useCallback(() => {
    onClose();
    openSubscriptionUpgradeModal();
  }, [onClose]);

  const openFeedback = useCallback(() => {
    onClose();
    openFeedbackHash();
  }, [onClose]);

  const openCommunity = useCallback(() => {
    onClose();
    openCommunityHash();
  }, [onClose]);

  const openDocs = useCallback(() => {
    onClose();
    router.push(localePath(locale, "docs"));
  }, [locale, onClose, router]);

  const handleLogout = useCallback(async () => {
    onClose();
    if (
      !window.confirm(
        `${um.logoutConfirmTitle}\n\n${um.logoutConfirmMessage}`,
      )
    ) {
      return;
    }
    try {
      await signOut();
    } finally {
      window.location.href = localePath(locale, "login");
    }
  }, [locale, onClose, um.logoutConfirmMessage, um.logoutConfirmTitle]);

  const layer = (
    <>
      <motion.div
        key="user-menu-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90]"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        className="fixed z-[100]"
        style={
          position
            ? {
                top: position.top,
                left: position.left,
                transform: position.transform,
              }
            : { visibility: "hidden" as const }
        }
      >
        <motion.div
          key="user-menu-panel"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.18 }}
        >
          <MenuCard>
          <div
            role="button"
            tabIndex={0}
            onClick={openSettings}
            onKeyDown={(e) => e.key === "Enter" && openSettings()}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2 transition-colors hover:bg-accent"
          >
            <SidebarUserAvatar
              user={user}
              nickname={nickname}
              email={user?.email}
              size={32}
            />
            <div className="min-w-0 flex-1 text-left">
              <div className="truncate text-sm font-semibold leading-normal text-foreground">
                {displayName}
              </div>
              <div className="truncate text-xs font-normal capitalize leading-normal text-muted-foreground">
                {planLevel}
              </div>
            </div>
            {planId !== "master" && (
              <Button
                variant="prismatic"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  openUpgrade();
                }}
              >
                {um.upgrade}
              </Button>
            )}
          </div>

          <MenuRow onClick={openCredits}>
            <span className="truncate text-sm font-normal leading-normal text-foreground">
              {um.credits}
            </span>
            <span className="flex shrink-0 items-center text-sm font-semibold leading-normal text-foreground">
              {credits === null ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                credits.toLocaleString()
              )}
            </span>
          </MenuRow>

          <MenuRow onClick={openUpgrade}>
            <span className="block truncate text-sm font-normal leading-normal text-foreground">
              {um.subscriptionPlan}
            </span>
          </MenuRow>

          <MenuDivider />

          <MenuRow onClick={openFeedback}>
            <span className="block truncate text-sm font-normal leading-normal text-foreground">
              {um.feedback}
            </span>
          </MenuRow>

          <MenuRow onClick={openDocs}>
            <span className="block truncate text-sm font-normal leading-normal text-foreground">
              {um.laperDocs}
            </span>
          </MenuRow>

          <MenuRow onClick={openCommunity}>
            <span className="block truncate text-sm font-normal leading-normal text-foreground">
              {um.communityMenuItem}
            </span>
          </MenuRow>

          <MenuDivider />

          <LanguageSubmenu onSelect={onClose} />

          <MenuRow onClick={openSettings}>
            <span className="truncate text-sm font-normal leading-normal text-foreground">
              {um.settings}
            </span>
            <Settings className="h-4 w-4 shrink-0 text-muted-foreground" />
          </MenuRow>

          <MenuDivider />

          <MenuRow onClick={() => void handleLogout()}>
            <span className="block truncate text-sm font-normal leading-normal text-foreground">
              {um.logout}
            </span>
          </MenuRow>
        </MenuCard>
        </motion.div>
      </div>
    </>
  );

  if (typeof document === "undefined") return null;
  return createPortal(layer, document.body);
}
