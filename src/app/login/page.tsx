import { cookies } from "next/headers";
import { AuthForm } from "@/components/auth/AuthForm";
import { DictionaryProvider } from "@/i18n/dictionary-context";
import { getDictionary } from "@/i18n/get-dictionary";
import { resolveLoginLocale } from "@/lib/resolve-login-locale";

type SearchParams = Promise<{
  next?: string;
  auth?: string;
  mode?: string;
  locale?: string;
}>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const initialMode = params.mode === "register" ? "register" : "login";
  const nextPath = params.next?.startsWith("/") ? params.next : undefined;

  const cookieStore = await cookies();
  const locale = resolveLoginLocale({
    localeParam: params.locale,
    nextPath,
    cookieLocale: cookieStore.get("NEXT_LOCALE")?.value,
  });
  const dict = await getDictionary(locale);

  return (
    <DictionaryProvider dict={dict} locale={locale}>
      <AuthForm
        dict={dict}
        locale={locale}
        initialMode={initialMode}
        nextPath={nextPath}
        authError={params.auth === "error"}
      />
    </DictionaryProvider>
  );
}
