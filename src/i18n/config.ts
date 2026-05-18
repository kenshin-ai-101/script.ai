export const locales = ["en", "zh", "es"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** Matches laper.ai marketing locale picker (flag + native language name). */
export const localeOptions: Record<
  Locale,
  { short: string; name: string; flag: string }
> = {
  en: { short: "EN", name: "English", flag: "🇺🇸" },
  zh: { short: "中文", name: "简体中文", flag: "🇨🇳" },
  es: { short: "ES", name: "Español", flag: "🇲🇽" },
};

export const localeLabels: Record<Locale, string> = {
  en: localeOptions.en.short,
  zh: localeOptions.zh.short,
  es: localeOptions.es.short,
};

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}
