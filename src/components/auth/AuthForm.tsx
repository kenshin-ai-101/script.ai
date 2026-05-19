"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { LoginSideShowcase } from "@/components/auth/LoginSideShowcase";
import { Button } from "@/components/ui/Button";
import {
  LAPER_WAVES_DEFAULTS,
  WavesBackground,
} from "@/components/waves/WavesBackground";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { Locale } from "@/i18n/config";
import {
  defaultPostAuthPath,
  signInWithEmail,
  signInWithGoogle,
  signInWithWeChat,
  signUpWithEmail,
} from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { localePath } from "@/lib/paths";

type Mode = "login" | "register";

const AUTH_FIELD =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-base font-medium text-foreground outline-none transition-[border-color] placeholder:text-muted-foreground focus:border-primary disabled:opacity-50";

function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function WeChatIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
      <path
        fill="#07C160"
        d="M8.5 3C4.91 3 2 5.46 2 8.5c0 1.74.9 3.28 2.3 4.3L3.6 15l2.55-1.28c.72.2 1.48.31 2.27.31.18 0 .36-.01.54-.02A6.2 6.2 0 0 1 8.5 16c3.59 0 6.5-2.46 6.5-5.5S12.09 3 8.5 3Zm-2.2 4.8a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Zm4.4 0a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z"
      />
      <path
        fill="#07C160"
        d="M15.5 9c-3.04 0-5.5 2.01-5.5 4.5 0 .44.08.86.22 1.26C8.1 13.1 6.5 12 6.5 12s1.74 1.5 4 1.5c.7 0 1.36-.12 1.98-.33L15 14.5l-.72-2.05C15.7 11.6 16 10.8 16 10c0-2.49-2.24-1-4.5-1Z"
      />
    </svg>
  );
}

function OAuthButton({
  children,
  icon,
  onClick,
  disabled,
}: {
  children: ReactNode;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 text-base font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
    >
      {icon}
      {children}
    </button>
  );
}

function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type={visible ? "text" : "password"}
        required
        autoComplete={autoComplete}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${AUTH_FIELD} pr-10`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-0.5 text-muted-foreground transition-colors hover:text-foreground"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? (
          <EyeOff className="h-5 w-5" />
        ) : (
          <Eye className="h-5 w-5" />
        )}
      </button>
    </div>
  );
}

export function AuthForm({
  dict,
  locale,
  initialMode = "login",
  nextPath,
  authError,
}: {
  dict: Dictionary;
  locale: Locale;
  initialMode?: Mode;
  nextPath?: string;
  authError?: boolean;
}) {
  const copy = dict.loginPage;
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const redirectPath = useMemo(
    () => nextPath ?? defaultPostAuthPath(locale),
    [locale, nextPath],
  );

  const configured = isSupabaseConfigured();
  const displayError = error ?? (authError ? copy.oauthError : null);

  const canSubmit =
    mode === "login"
      ? Boolean(email && password)
      : Boolean(email && password && confirmPassword && password === confirmPassword);

  async function runOAuth(
    action: (locale: string, next?: string) => Promise<void>,
  ) {
    setError(null);
    setInfo(null);
    if (!configured) {
      setError(dict.app.configureAuth);
      return;
    }
    setLoading(true);
    try {
      await action(locale, redirectPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.genericError);
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);

    if (!configured) {
      setError(dict.app.configureAuth);
      return;
    }

    if (mode === "register" && password !== confirmPassword) {
      setError(copy.passwordMismatch);
      return;
    }

    setLoading(true);

    try {
      if (mode === "login") {
        const { error: signInError } = await signInWithEmail(
          email,
          password,
          locale,
          redirectPath,
        );
        if (signInError) {
          setError(signInError.message);
          setLoading(false);
        }
        return;
      }

      const { error: signUpError } = await signUpWithEmail(
        email,
        password,
        locale,
      );
      if (signUpError) {
        setError(signUpError.message);
      } else {
        setInfo(copy.signUpSuccess);
      }
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.genericError);
      setLoading(false);
    }
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-background">
      <div className="pointer-events-none fixed inset-0 z-0">
        <WavesBackground {...LAPER_WAVES_DEFAULTS} />
      </div>

      <div className="absolute inset-0 z-10 flex items-center justify-center">
        <div className="flex h-full w-full max-w-7xl items-center justify-center gap-24 px-12">
          <div className="flex w-96 shrink-0 flex-col justify-center gap-6">
            <header className="text-center">
              <h1 className="text-2xl leading-normal font-normal text-foreground">
                {copy.title}
                <br />
                {copy.titleSecondLine}
              </h1>
              <p className="mt-0 text-lg leading-relaxed text-foreground">
                {copy.subtitle}
              </p>
            </header>

            <div className="rounded-2xl bg-card px-7 pt-11 pb-7 shadow-[var(--shadow-lg)]">
              <div className="mb-3">
                <OAuthButton
                  disabled={loading}
                  icon={<GoogleIcon />}
                  onClick={() => runOAuth(signInWithGoogle)}
                >
                  {copy.continueGoogle}
                </OAuthButton>
              </div>
              <OAuthButton
                disabled={loading}
                icon={<WeChatIcon />}
                onClick={() => runOAuth(signInWithWeChat)}
              >
                {copy.continueWeChat}
              </OAuthButton>

              <div className="my-3 flex items-center justify-center">
                <span className="text-xs text-foreground uppercase">
                  {copy.or}
                </span>
              </div>

              <form className="space-y-3" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="email" className="sr-only">
                    {copy.email}
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={copy.email}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={AUTH_FIELD}
                  />
                </div>

                <PasswordInput
                  id="password"
                  label={copy.password}
                  value={password}
                  onChange={setPassword}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                />

                {mode === "register" && (
                  <PasswordInput
                    id="confirm-password"
                    label={copy.confirmPassword}
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    autoComplete="new-password"
                  />
                )}

                {displayError && (
                  <p className="text-sm text-destructive" role="alert">
                    {displayError}
                  </p>
                )}
                {info && (
                  <p className="text-sm text-primary" role="status">
                    {info}
                  </p>
                )}

                <Button
                  type="submit"
                  variant="prismatic"
                  size="large"
                  disabled={!canSubmit}
                  loading={loading}
                  className="w-full justify-center"
                >
                  {mode === "login" ? copy.submitLogin : copy.submitRegister}
                </Button>
              </form>

              <button
                type="button"
                className="mt-4 w-full text-center text-sm text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => {
                  setMode(mode === "login" ? "register" : "login");
                  setError(null);
                  setInfo(null);
                }}
              >
                {mode === "login" ? (
                  <>
                    {copy.noAccount}{" "}
                    <span className="font-medium text-primary">
                      {copy.register}
                    </span>
                  </>
                ) : (
                  <>
                    {copy.hasAccount}{" "}
                    <span className="font-medium text-primary">
                      {copy.login}
                    </span>
                  </>
                )}
              </button>

              <p className="mt-6 pt-2 text-center text-xs leading-relaxed text-muted-foreground">
                {copy.legalPrefix}{" "}
                <Link
                  href={localePath(locale, "legal/terms")}
                  className="text-muted-foreground underline hover:text-foreground"
                >
                  {copy.termsLink}
                </Link>{" "}
                {copy.and}{" "}
                <Link
                  href={localePath(locale, "legal/privacy")}
                  className="text-muted-foreground underline hover:text-foreground"
                >
                  {copy.privacyLink}
                </Link>
              </p>
            </div>
          </div>

          <div className="hidden h-full shrink-0 items-center py-12 lg:flex">
            <LoginSideShowcase />
          </div>
        </div>
      </div>
    </div>
  );
}
