"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { AuthFormFallback } from "@/components/auth/AuthFormFallback";

const AuthForm = dynamic(
  () => import("@/components/auth/AuthForm").then((m) => m.AuthForm),
  { ssr: false, loading: () => <AuthFormFallback /> },
);

type Mode = "login" | "register";

export function AuthFormClient({
  dict,
  locale,
  initialMode,
  nextPath,
  authError,
}: {
  dict: Dictionary;
  locale: Locale;
  initialMode?: Mode;
  nextPath?: string;
  authError?: boolean;
}) {
  return (
    <AuthForm
      dict={dict}
      locale={locale}
      initialMode={initialMode}
      nextPath={nextPath}
      authError={authError}
    />
  );
}
