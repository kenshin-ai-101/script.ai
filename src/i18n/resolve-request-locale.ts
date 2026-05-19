import type { NextRequest } from "next/server";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";

export const LOCALE_COOKIE = "NEXT_LOCALE";

function localeFromAcceptLanguage(header: string | null): Locale | null {
  if (!header) return null;
  const lower = header.toLowerCase();
  if (lower.includes("zh")) return "zh";
  if (lower.includes("es")) return "es";
  if (lower.includes("en")) return "en";
  return null;
}

export function resolveRequestLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  if (cookie && isLocale(cookie)) return cookie;

  const fromHeader = localeFromAcceptLanguage(
    request.headers.get("accept-language"),
  );
  if (fromHeader) return fromHeader;

  return defaultLocale;
}
