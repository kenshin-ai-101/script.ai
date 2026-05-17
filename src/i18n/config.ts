export const locales = ["en", "zh", "es"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeLabels: Record<Locale, string> = {
  en: "EN",
  zh: "中文",
  es: "ES",
};

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}
