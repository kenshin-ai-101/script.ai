"use client";

import dynamic from "next/dynamic";
import { AuthFormFallback } from "@/components/auth/AuthFormFallback";

const AuthForm = dynamic(
  () => import("@/components/auth/AuthForm").then((m) => m.AuthForm),
  { ssr: false, loading: () => <AuthFormFallback /> },
);

type Mode = "login" | "register";

export function AuthFormClient({
  initialMode,
  nextPath,
  authError,
}: {
  initialMode?: Mode;
  nextPath?: string;
  authError?: boolean;
}) {
  return (
    <AuthForm
      initialMode={initialMode}
      nextPath={nextPath}
      authError={authError}
    />
  );
}
