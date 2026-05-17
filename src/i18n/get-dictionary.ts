import type { Locale } from "./config";

export type Dictionary = typeof import("@/messages/en.json");

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("@/messages/en.json").then((m) => m.default),
  zh: () => import("@/messages/zh.json").then((m) => m.default),
  es: () => import("@/messages/es.json").then((m) => m.default),
};

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  return dictionaries[locale]();
}
