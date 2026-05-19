import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { stripLocalePrefix } from "@/lib/paths";

/** Locale for `/login` — matches production login i18n routing. */
export function resolveLoginLocale(options: {
  localeParam?: string | null;
  nextPath?: string | null;
  cookieLocale?: string | null;
}): Locale {
  if (options.localeParam && isLocale(options.localeParam)) {
    return options.localeParam;
  }

  if (options.nextPath?.startsWith("/")) {
    const normalized = stripLocalePrefix(options.nextPath);
    if (normalized !== options.nextPath) {
      const segment = options.nextPath.split("/").filter(Boolean)[0];
      if (segment && isLocale(segment)) {
        return segment;
      }
    }
  }

  if (options.cookieLocale && isLocale(options.cookieLocale)) {
    return options.cookieLocale;
  }

  return defaultLocale;
}
