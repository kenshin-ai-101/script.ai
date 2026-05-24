"use client";

import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

const inputClassName =
  "h-9 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground shadow-sm outline-none transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-muted-foreground focus-visible:border-primary";

const textareaClassName =
  "w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground shadow-sm outline-none transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-muted-foreground focus-visible:border-primary";

type ProjectTextFieldProps = {
  label: string;
  error?: string | null;
} & InputHTMLAttributes<HTMLInputElement>;

export function ProjectTextField({
  label,
  error,
  className,
  ...props
}: ProjectTextFieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-foreground">{label}</span>
      <input
        className={[inputClassName, error ? "border-destructive" : "", className]
          .filter(Boolean)
          .join(" ")}
        {...props}
      />
      {error ? (
        <span className="text-xs text-destructive" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}

type ProjectTextAreaProps = {
  label: string;
} & TextareaHTMLAttributes<HTMLTextAreaElement>;

export function ProjectTextArea({
  label,
  className,
  ...props
}: ProjectTextAreaProps) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-foreground">{label}</span>
      <textarea
        className={[textareaClassName, className].filter(Boolean).join(" ")}
        {...props}
      />
    </label>
  );
}

export function ProjectFormSectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-1 mt-2 border-t border-border/60 pt-4 text-sm font-semibold text-foreground">
      {children}
    </h3>
  );
}

export const PROJECT_CURRENCY_CODES = [
  "USD",
  "CNY",
  "EUR",
  "GBP",
  "JPY",
  "KRW",
  "HKD",
  "AUD",
  "CAD",
] as const;

export type ProjectCurrencyCode = (typeof PROJECT_CURRENCY_CODES)[number];
