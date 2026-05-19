import type { Locale } from "./config";

export type Dictionary = typeof import("@/messages/en.json");

function loadMessageModule(
  module: Dictionary | { default: Dictionary },
): Dictionary {
  if (
    module &&
    typeof module === "object" &&
    "default" in module &&
    module.default
  ) {
    return module.default;
  }
  return module as Dictionary;
}

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("@/messages/en.json").then(loadMessageModule),
  zh: () => import("@/messages/zh.json").then(loadMessageModule),
  es: () => import("@/messages/es.json").then(loadMessageModule),
};

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  return dictionaries[locale]();
}
