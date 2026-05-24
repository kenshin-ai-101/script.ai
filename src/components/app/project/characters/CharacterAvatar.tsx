"use client";

import type { LoroCharacter } from "@/lib/laper-loro";
import {
  characterCardGradient,
  normalizeCharacterColor,
} from "@/lib/character-entity";

type CharacterAvatarProps = {
  character: Pick<LoroCharacter, "name" | "color" | "avatar">;
  size?: number;
  className?: string;
};

export function CharacterAvatar({
  character,
  size = 32,
  className = "",
}: CharacterAvatarProps) {
  const name = character.name?.trim() || "?";
  const initials = name.slice(0, 2).toUpperCase();
  const color = normalizeCharacterColor(character.color);
  const avatar = character.avatar?.trim();
  const dimension = { width: size, height: size };
  const fontSize = Math.max(10, Math.floor(size * 0.38));

  if (avatar) {
    return (
      <div
        className={`flex-shrink-0 overflow-hidden rounded-full ${className}`}
        style={dimension}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatar}
          alt={name}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full ${className}`}
      style={{
        ...dimension,
        background: characterCardGradient(color),
      }}
    >
      <span
        className="select-none font-semibold text-white"
        style={{
          fontSize,
          lineHeight: 1,
          textShadow: "0 1px 2px rgba(0,0,0,0.2)",
        }}
      >
        {initials}
      </span>
    </div>
  );
}
