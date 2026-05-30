"use client";

type CreateProjectSuccessToastProps = {
  title: string;
  message: string;
};

/** Success toast shown after Projects → New Script lands on the editor. */
export function CreateProjectSuccessToast({
  title,
  message,
}: CreateProjectSuccessToastProps) {
  return (
    <div
      className="pointer-events-none fixed bottom-6 right-6 z-[130] max-w-sm rounded-xl border border-border/70 bg-background px-4 py-3 shadow-[0_14px_40px_rgba(15,23,42,0.14)]"
      role="status"
      aria-live="polite"
    >
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
