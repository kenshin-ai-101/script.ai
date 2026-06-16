"use client";

import {
  Suspense,
  forwardRef,
  useMemo,
  useState,
  type RefObject,
} from "react";
import type { User } from "@supabase/supabase-js";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import Image from "next/image";

import { useDictionary } from "@/i18n/dictionary-context";
import { PrismaticBurst } from "@/components/ui/prismatic/PrismaticBurstLazy";

const UPGRADE_RAY_COLORS = [
  "#00843D",
  "#00A78E",
  "#C8102E",
  "#FF6900",
  "#FFD700",
  "#8B1538",
] as const;

/** Sidebar upgrade card — sharper rays, stronger light. */
const UPGRADE_RAY_CONFIG = {
  intensity: 38,
  speed: 0.72,
  animationType: "rotate3d" as const,
  distort: 44,
  rayCount: 8,
  noiseAmount: 0.48,
  performanceMode: "normal" as const,
  colors: [...UPGRADE_RAY_COLORS],
};

const UPGRADE_LAYER_STYLE = {
  transform: "translateZ(0)",
  backfaceVisibility: "hidden" as const,
  contain: "strict" as const,
};

const AVATAR_PALETTE = [
  "#1a4a35",
  "#0d3d2a",
  "#2d6b4f",
  "#3d8b68",
  "#00A78E",
  "#00897B",
  "#006B5A",
  "#2E7D32",
] as const;

function hashSeed(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function avatarColors(seed: string): [string, string, string] {
  const base = hashSeed(seed);
  const a = AVATAR_PALETTE[base % AVATAR_PALETTE.length];
  const b = AVATAR_PALETTE[(base + 3) % AVATAR_PALETTE.length];
  const c = AVATAR_PALETTE[(base + 7) % AVATAR_PALETTE.length];
  return [a, b, c];
}

function displayInitials(nickname?: string | null, email?: string | null): string {
  const source = nickname?.trim() || email?.split("@")[0]?.trim() || "U";
  return source.slice(0, 2).toUpperCase();
}

export function SidebarUserAvatar({
  user,
  nickname,
  email,
  size = 40,
}: {
  user: User | null;
  nickname?: string | null;
  email?: string | null;
  size?: number;
}) {
  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const avatarUrl =
    (typeof meta?.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta?.picture === "string" && meta.picture) ||
    null;
  const seed = user?.id || email || nickname || "guest";
  const [c0, c1, c2] = avatarColors(seed);
  const initials = displayInitials(nickname, email);
  const fontSize = Math.floor(size * 0.4);

  if (avatarUrl) {
    return (
      <span
        className="relative block shrink-0 overflow-hidden rounded-full"
        style={{ width: size, height: size }}
      >
        <Image
          src={avatarUrl}
          alt={nickname || email || "User"}
          fill
          unoptimized
          className="object-cover"
        />
      </span>
    );
  }

  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full text-white"
      style={{
        width: size,
        height: size,
        fontSize,
        lineHeight: 1,
        textShadow: "0 1px 2px rgba(0,0,0,0.2)",
        background: `
          radial-gradient(circle at 30% 30%, ${c0} 0%, transparent 70%),
          radial-gradient(circle at 70% 40%, ${c1} 0%, transparent 70%),
          radial-gradient(circle at 50% 80%, ${c2} 0%, transparent 70%),
          ${c0}
        `,
      }}
    >
      {initials}
    </span>
  );
}

const SidebarUserProfileButton = forwardRef<
  HTMLButtonElement,
  {
    user: User | null;
    nickname: string;
    email?: string | null;
    planLevel: string;
    menuOpen?: boolean;
    onClick: () => void;
  }
>(function SidebarUserProfileButton(
  { user, nickname, email, planLevel, menuOpen = false, onClick },
  ref,
) {
  const [hovered, setHovered] = useState(false);
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });
  const spotX = `${pointer.x * 100}%`;
  const spotY = `${pointer.y * 100}%`;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setPointer({
            x: (event.clientX - rect.left) / rect.width,
            y: (event.clientY - rect.top) / rect.height,
          });
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative flex w-full items-center gap-2 px-2 py-2 transition-all duration-200"
      >
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              background: `radial-gradient(circle at ${spotX} ${spotY},
                rgba(0, 0, 0, 0.15) 0%,
                rgba(0, 0, 0, 0.05) 50%,
                transparent 100%)`,
              filter: "blur(10px)",
              transform: hovered ? "scale(1.15)" : "scale(1)",
              transition: "transform 0.4s ease-out",
            }}
          />
          <motion.div
            aria-hidden
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle 50px at ${spotX} ${spotY},
                rgba(0, 0, 0, 0.08),
                transparent)`,
            }}
            animate={{ opacity: hovered ? 0.5 : 0 }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <div className="relative z-10 h-10 w-10 shrink-0 overflow-hidden rounded-full">
          <SidebarUserAvatar
            user={user}
            nickname={nickname}
            email={email}
            size={40}
          />
        </div>

        <div className="relative z-10 min-w-0 flex-1">
          <span className="block w-full truncate text-left text-sm text-foreground">
            {nickname}
          </span>
          <span className="block w-full truncate text-left text-xs capitalize text-muted-foreground">
            {planLevel}
          </span>
        </div>

        <ChevronDown
          className={`relative z-10 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${menuOpen ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
    </div>
  );
});

export function UpgradeUserSection({
  user,
  credits,
  planLevel,
  menuOpen = false,
  profileAnchorRef,
  onUpgradeClick,
  onUserClick,
}: {
  user: User | null;
  credits: number;
  planLevel: string;
  menuOpen?: boolean;
  profileAnchorRef?: RefObject<HTMLButtonElement | null>;
  onUpgradeClick: () => void;
  onUserClick: () => void;
}) {
  const { dict } = useDictionary();
  const shell = dict.app.shell;

  const nickname = useMemo(() => {
    const meta = user?.user_metadata as Record<string, unknown> | undefined;
    const fromMeta =
      (typeof meta?.nickname === "string" && meta.nickname) || null;
    return fromMeta || user?.email?.split("@")[0] || shell.userFallback;
  }, [shell.userFallback, user]);

  return (
    <div
      className="relative overflow-hidden rounded-2xl"
      style={{
        boxShadow:
          "0 2px 8px -1px rgba(0, 0, 0, 0.08), 0 4px 16px -2px rgba(0, 0, 0, 0.06), 0 8px 24px -4px rgba(0, 0, 0, 0.04)",
        contain: "layout paint",
      }}
    >
      <div
        className="absolute inset-0 overflow-hidden rounded-2xl"
        style={UPGRADE_LAYER_STYLE}
      >
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(to right, #7a8a7d, #95a198)",
            opacity: 0.58,
          }}
        />
        <div
          className="absolute inset-0"
          style={{ filter: "blur(20px)" }}
        >
          <Suspense fallback={null}>
            <PrismaticBurst {...UPGRADE_RAY_CONFIG} />
          </Suspense>
        </div>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: 0.22,
            backgroundImage:
              "radial-gradient(circle at center, rgba(0, 0, 0, 0.28) 0.8px, transparent 0.8px)",
            backgroundSize: "8px 8px",
            zIndex: 5,
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col gap-2 px-3 pb-2 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-primary-foreground">
            {credits}
            {shell.creditsUnit}
          </span>
          <button
            type="button"
            onClick={onUpgradeClick}
            className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-primary-foreground backdrop-blur-sm transition-all duration-200 hover:bg-white/30"
          >
            {shell.upgrade}
          </button>
        </div>

        <p className="text-xs leading-tight text-primary-foreground/80">
          {shell.earnDescription}
        </p>

        <SidebarUserProfileButton
          ref={profileAnchorRef}
          user={user}
          nickname={nickname}
          email={user?.email}
          planLevel={planLevel}
          menuOpen={menuOpen}
          onClick={onUserClick}
        />
      </div>
    </div>
  );
}
