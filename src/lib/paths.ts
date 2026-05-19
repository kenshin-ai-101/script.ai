import { isLocale, type Locale } from "@/i18n/config";

/** Public URL without locale prefix (matches laper.ai). */
export function localePath(_locale: Locale, path = "") {
  const trimmed = path.replace(/^\/+/, "");
  return trimmed ? `/${trimmed}` : "/";
}

/** Strip legacy `/en/...` style prefixes from a pathname. */
export function stripLocalePrefix(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] && isLocale(segments[0])) {
    const rest = segments.slice(1).join("/");
    return rest ? `/${rest}` : "/";
  }
  return pathname || "/";
}
