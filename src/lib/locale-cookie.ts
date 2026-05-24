import type { Locale } from "@/i18n/config";

export function persistLocaleCookie(next: Locale) {
  document.cookie = `NEXT_LOCALE=${next};path=/;max-age=31536000`;
}
