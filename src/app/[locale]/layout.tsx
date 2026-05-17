import { notFound } from "next/navigation";
import { DictionaryProvider } from "@/i18n/dictionary-context";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, locales, type Locale } from "@/i18n/config";
import { HtmlLang } from "@/components/HtmlLang";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale as Locale);

  return (
    <DictionaryProvider dict={dict} locale={locale as Locale}>
      <HtmlLang locale={locale as Locale} />
      {children}
    </DictionaryProvider>
  );
}
