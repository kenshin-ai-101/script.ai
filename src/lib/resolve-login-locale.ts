import { defaultLocale, isLocale, type Locale } from "@/i18n/config";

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
    const segment = options.nextPath.split("/").filter(Boolean)[0];
    if (segment && isLocale(segment)) {
      return segment;
    }
  }

  if (options.cookieLocale && isLocale(options.cookieLocale)) {
    return options.cookieLocale;
  }

  return defaultLocale;
}
