import type { Locale } from "@/i18n/config";

export function localePath(locale: Locale, path = "") {
  const normalized = path.startsWith("/") ? path : path ? `/${path}` : "";
  return `/${locale}${normalized}`;
}
